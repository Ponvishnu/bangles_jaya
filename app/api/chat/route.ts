import { asc, eq } from 'drizzle-orm';
import { db, ensureDb } from '@/lib/db';
import { aiLogs, chatMessages } from '@/lib/db/schema';
import { getFaqs, getLessons, getProducts, getSettings } from '@/lib/data';
import { cleanText, jsonError, originAllowed, rateLimit } from '@/lib/http';

function cleanSessionId(raw: unknown) {
  const value = String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
  return value.length >= 8 ? value : '';
}

function detectTopic(q: string) {
  if (/(hair|pin|comb|vanki|கூந்தல்|பின்|சீப்பு|வங்கி)/iu.test(q)) return 'hair-accessories';
  if (/(custom|customi[sz]|saree|sari|size|measure|தனிப்பயன்|நிறம்|அளவு|சேலை)/iu.test(q)) return 'custom-bangles';
  if (/(class|course|lesson|learn|subscription|subscribe|வகுப்பு|பாடம்|பயிற்சி)/iu.test(q)) return 'online-classes';
  if (/(price|cost|rate|discount|offer|gift|விலை|சலுகை|பரிசு)/iu.test(q)) return 'pricing-offers';
  if (/(track|order|delivery|shipping|return|refund|ஆர்டர்|டெலிவரி)/iu.test(q)) return 'orders-delivery';
  return 'catalog';
}

function tokenizeUnicode(text: string) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter((w) => w.length >= 2);
}

async function askExternalProvider(
  systemPrompt: string,
  contextBlock: string,
  history: { role: 'user' | 'model'; text: string }[],
  question: string,
  tamil: boolean
): Promise<{ answer: string; source: string } | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const fullSystem = `${systemPrompt}\n\nRespond in ${tamil ? 'Tamil (தமிழ்)' : 'English'}. Be concise, warm, and factual. Only state prices, stock, class details, and policies present in the STUDIO DATA below. Never invent prices or expose admin credentials.\n\nSTUDIO DATA:\n${contextBlock}`;

  if (geminiKey) {
    try {
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const contents = [
        ...history.slice(-6).map((m) => ({
          role: m.role,
          parts: [{ text: m.text }],
        })),
        { role: 'user', parts: [{ text: question }] },
      ];
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: fullSystem }] },
            contents,
            generationConfig: { temperature: 0.35, maxOutputTokens: 320 },
          }),
        }
      );
      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) return { answer: text, source: 'gemini' };
      }
    } catch {
      // Fall back to DB-grounded responder
    }
  }

  if (openaiKey) {
    try {
      const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.35,
          max_tokens: 320,
          messages: [
            { role: 'system', content: fullSystem },
            ...history.slice(-6).map((m) => ({
              role: m.role === 'model' ? ('assistant' as const) : ('user' as const),
              content: m.text,
            })),
            { role: 'user', content: question },
          ],
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.choices?.[0]?.message?.content?.trim();
        if (text) return { answer: text, source: 'openai' };
      }
    } catch {
      // Fall back to DB-grounded responder
    }
  }

  return null;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const sessionId = cleanSessionId(url.searchParams.get('sessionId'));
  await ensureDb();

  const providerMode = process.env.GEMINI_API_KEY?.trim()
    ? 'gemini'
    : process.env.OPENAI_API_KEY?.trim()
      ? 'openai'
      : 'studio-db';

  if (!sessionId) {
    return Response.json({ sessionId: '', messages: [], providerMode });
  }

  const rows = await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.sessionId, sessionId))
    .orderBy(asc(chatMessages.id));

  return Response.json({
    sessionId,
    providerMode,
    messages: rows.slice(-40).map((row) => ({
      id: row.id,
      role: row.role === 'you' ? 'you' : 'bot',
      text: row.content,
      source: row.source,
      createdAt: row.createdAt,
    })),
  });
}

export async function DELETE(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  const url = new URL(request.url);
  const sessionId = cleanSessionId(url.searchParams.get('sessionId'));
  if (!sessionId) return Response.json({ cleared: true });
  await ensureDb();
  await db.delete(chatMessages).where(eq(chatMessages.sessionId, sessionId));
  return Response.json({ cleared: true });
}

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError('Invalid origin.', 403);
  if (!rateLimit(request, 'chat', 30)) {
    return jsonError('Please pause briefly before asking another question.', 429);
  }

  const body = await request.json().catch(() => ({}));
  const tamil = body.lang === 'ta';
  const sessionId = cleanSessionId(body.sessionId);
  const rawQuestion = cleanText(body.question, 240);
  const question = rawQuestion.toLowerCase();
  if (!question) return jsonError('Please enter a question.');

  await ensureDb();
  const [faqs, products, lessons, settings] = await Promise.all([
    getFaqs(),
    getProducts(),
    getLessons(),
    getSettings(),
  ]);

  if (settings.aiEnabled === 'false') {
    return Response.json(
      {
        error: tamil
          ? 'AI உதவியாளர் தற்காலிகமாக நிறுத்தப்பட்டுள்ளது. Contact பக்கத்தைப் பாருங்கள்.'
          : 'Bangles Assistant is currently paused by the studio. Please reach out via the Contact page.',
      },
      { status: 503 }
    );
  }

  const topic = detectTopic(question);

  // Load recent conversation history for session continuity
  let recentHistory: { role: 'user' | 'model'; text: string }[] = [];
  if (sessionId) {
    try {
      const prior = await db
        .select()
        .from(chatMessages)
        .where(eq(chatMessages.sessionId, sessionId))
        .orderBy(asc(chatMessages.id));
      recentHistory = prior.slice(-8).map((row) => ({
        role: row.role === 'you' ? 'user' : 'model',
        text: row.content,
      }));
      await db.insert(chatMessages).values({
        sessionId,
        role: 'you',
        content: rawQuestion,
        topic,
        lang: tamil ? 'ta' : 'en',
        source: 'user',
          adminRead: 0,
        createdAt: new Date().toISOString(),
      });
    } catch {
      // Continue cleanly even if message history write fails
    }
  }

  async function recordAndRespond(answer: string, source: string) {
    const timestamp = new Date().toISOString();
    let messageId = 0;
    try {
      await db.insert(aiLogs).values({
        question: rawQuestion.slice(0, 160),
        topic,
        lang: tamil ? 'ta' : 'en',
        source,
        createdAt: timestamp,
      });
      if (sessionId) {
        const inserted = await db
          .insert(chatMessages)
          .values({
            sessionId,
            role: 'bot',
            content: answer,
            topic,
            lang: tamil ? 'ta' : 'en',
            source,
            adminRead: 1,
            createdAt: timestamp,
          })
          .returning({ id: chatMessages.id });
        messageId = inserted[0]?.id || 0;
      }
    } catch {
      // Never fail chat delivery if logging fails
    }
    return Response.json({ answer, source, createdAt: timestamp, id: messageId, sessionId });
  }

  const systemPrompt =
    settings.aiSystemPrompt ||
    'You are the Jaya Bridal Bangles Assistant helping shoppers choose bangles, hairpins, custom bangle sets, and online classes.';
  const catalogContext = products
    .map(
      (p) =>
        `- ${p.name} (${p.category}, ${p.occasion}, color: ${p.color}, material: ${p.material}, price: ₹${p.price}${p.isDemo ? ' sample' : ''}, stock: ${p.stock})`
    )
    .join('\n');
  const classContext = `Lessons (${lessons.length}): ${lessons.map((l) => l.title).join(', ')}. Live class: ${settings.classTitle || 'Silk-thread bangle workshop'}${settings.classStartsAt ? ` on ${settings.classStartsAt}` : ''}. Subscription: ${settings.classSubscriptionPrice ? `₹${settings.classSubscriptionPrice} for ${settings.classSubscriptionDays || 30} days` : 'Ask via Contact / Class page'}.`;
  const customContext = `Customization options: ${settings.customizationOptions || 'Colors: Ruby, Rose, Green, Gold, Ivory; Sizes: 2.2, 2.4, 2.6, 2.8; Designs: Classic, Temple, Floral; Embellishments: None, Kemp (+₹350), Pearl (+₹350)'}.`;

  const providerResult = await askExternalProvider(
    systemPrompt,
    `PRODUCTS:\n${catalogContext}\n\nCLASSES:\n${classContext}\n\nCUSTOMIZATION:\n${customContext}`,
    recentHistory,
    rawQuestion,
    tamil
  );
  if (providerResult) {
    return recordAndRespond(providerResult.answer, providerResult.source);
  }

  // Bilingual greetings
  if (/^(hi|hello|hey|vanakkam|namaste|வணக்கம்|ஹலோ)$/i.test(question.trim())) {
    return recordAndRespond(
      tamil
        ? `வணக்கம்! எங்கள் ஸ்டுடியோவில் ${products.length} கைவினை வடிவங்கள் மற்றும் ${lessons.length} ஆன்லைன் வகுப்பு பாடங்கள் உள்ளன. மணப்பெண் வளையல்கள், கூந்தல் அலங்காரம், சேலை நிறப் பொருத்தம் அல்லது வகுப்புகள் பற்றி கேளுங்கள்.`
        : `Vanakkam! We have ${products.length} handcrafted bangle and hair adornment designs plus ${lessons.length} silk-thread class lessons. Ask me about bridal sets, hairpins, saree color matching, pricing, or classes.`,
      'studio-db'
    );
  }

  // Grounded Unicode database responder
  const words = tokenizeUnicode(rawQuestion);
  const faqMatches = faqs
    .map((faq) => ({
      faq,
      score: words.reduce(
        (score, word) =>
          score +
          (`${faq.question} ${faq.answer} ${faq.questionTa} ${faq.answerTa} ${faq.category}`
            .toLowerCase()
            .includes(word)
            ? 1
            : 0),
        0
      ),
    }))
    .sort((left, right) => right.score - left.score);

  if (/(hair|hairpin|pins|comb|vanki|accessories|கூந்தல்|பின்|சீப்பு|வங்கி)/iu.test(question)) {
    const hair = products.filter((p) => p.category === 'Hair Accessories');
    if (hair.length) {
      return recordAndRespond(
        tamil
          ? `எங்கள் கூந்தல் அலங்காரத் தொகுப்பு (${hair.length} வடிவங்கள்): ${hair
              .map((p) => `${p.name} — ₹${p.price.toLocaleString('en-IN')} (${p.material})`)
              .join('; ')}. அனைத்தையும் Hair Accessories பக்கத்தில் பார்க்கலாம்.`
          : `Our handcrafted hair adornments (${hair.length} designs): ${hair
              .map((p) => `${p.name} (${p.material}, ₹${p.price.toLocaleString('en-IN')})`)
              .join('; ')}. Browse them under Hair Accessories.`,
        'studio-db'
      );
    }
  }

  if (/(bridal|wedding|marriage|மணப்பெண்|திருமண)/iu.test(question)) {
    const bridal = products.filter((p) => p.occasion.toLowerCase() === 'bridal').slice(0, 4);
    if (bridal.length) {
      return recordAndRespond(
        tamil
          ? `மணப்பெண் சிறப்புத் தொகுப்பு: ${bridal
              .map((p) => `${p.name} (${p.color}, ₹${p.price.toLocaleString('en-IN')})`)
              .join('; ')}. உங்கள் சேலை நிறத்திற்கேற்ப எந்த வடிவத்தையும் தனிப்பயனாக்கலாம்.`
          : `Our featured Bridal sets include ${bridal
              .map((p) => `${p.name} (${p.color}, ₹${p.price.toLocaleString('en-IN')})`)
              .join('; ')}. Open any design to choose your exact size (2.2–2.8) and Kemp or pearl finish.`,
        'studio-db'
      );
    }
  }

  if (/(class|course|lesson|learn|subscription|subscribe|வகுப்பு|பாடம்|பயிற்சி)/iu.test(question)) {
    const subInfo = settings.classSubscriptionPrice
      ? tamil
        ? `முழு வகுப்பு சந்தா: ₹${settings.classSubscriptionPrice} (${settings.classSubscriptionDays || 30} நாட்களுக்கு).`
        : `Full class access is ₹${settings.classSubscriptionPrice} for ${settings.classSubscriptionDays || 30} days.`
      : tamil
        ? 'விலை மற்றும் கால அளவை வகுப்புப் பக்கத்தில் உறுதி செய்யலாம்.'
        : 'Full access details are shown on the Online Class page.';
    return recordAndRespond(
      tamil
        ? `முதல் 2 நிமிட வகுப்பு முன்னோட்டம் இலவசம். ${lessons.length} பாடங்கள் உள்ளன: ${lessons
            .map((l) => l.title)
            .join(', ')}. ${subInfo}`
        : `Watch the free 2-minute preview on the Online Class page. The curriculum covers ${lessons.length} lessons: ${lessons
            .map((l) => l.title)
            .join(', ')}. ${subInfo}`,
      'studio-db'
    );
  }

  if (/(gift|gifting|present|பரிசு)/iu.test(question)) {
    const gifts = products.filter((p) => p.occasion.toLowerCase() === 'gifting').slice(0, 4);
    if (gifts.length) {
      return recordAndRespond(
        tamil
          ? `பரிசுத் தேர்வுகள்: ${gifts.map((g) => `${g.name} (₹${g.price.toLocaleString('en-IN')})`).join(', ')}. Gifts பக்கத்தில் பாருங்கள்.`
          : `Handcrafted gifting pieces include ${gifts
              .map((g) => `${g.name} (₹${g.price.toLocaleString('en-IN')})`)
              .join(', ')}. Browse the Gifts page or add gift wrap at checkout.`,
        'studio-db'
      );
    }
  }

  if (/(offer|offers|discount|sale|சலுகை|தள்ளுபடி)/iu.test(question)) {
    return recordAndRespond(
      tamil
        ? 'சலுகைகள் பக்கத்தில் தற்போதைய கடை சலுகைகளைப் பாருங்கள். முதல் ஆர்டருக்கான 5% தள்ளுபடி checkout-ல் தானாகக் கணக்கிடப்படும்.'
        : 'Visit the Offers page for featured studio selections. An automatic 5% welcome discount applies at checkout on eligible first orders.',
      'studio-db'
    );
  }

  if (/(return|refund|privacy|terms|policy|delivery|shipping|டெலிவரி|கொள்கை)/iu.test(question)) {
    const policy = settings.deliveryPolicy || 'Delivery timing and charges are confirmed with each order.';
    const custom =
      settings.customPolicy || 'Custom designs are confirmed with you before the studio begins making them.';
    return recordAndRespond(
      tamil
        ? `டெலிவரி: ${policy} தனிப்பயன் ஆர்டர்: ${custom}`
        : `Delivery: ${policy} Custom orders: ${custom} Full policies are linked in the footer.`,
      'studio-db'
    );
  }

  if (/(track|tracking|order|status|dispatch|ஆர்டர்)/iu.test(question)) {
    return recordAndRespond(
      tamil
        ? 'உங்கள் ஆர்டர் எண் மற்றும் checkout மின்னஞ்சலைப் பயன்படுத்தி Track Order பக்கத்தில் நிலையைப் பார்க்கலாம்.'
        : 'Check your live order status on the Track Order page using your order number and checkout email.',
      'studio-db'
    );
  }

  if (/(saree|sari|match|matching|outfit|colour|color|size|custom|நிறம்|அளவு|சேலை|தனிப்பயன்)/iu.test(question)) {
    const colours = [
      ...new Set(
        products
          .filter((product) => product.category === 'Bangles')
          .map((product) => product.color)
          .filter(Boolean)
      ),
    ].slice(0, 6);
    return recordAndRespond(
      tamil
        ? `உங்கள் சேலை நிறத்தையும் அளவையும் (2.2 – 2.8) தேர்வு செய்யலாம். வளையல் நிறங்கள்: ${colours.join(', ')}. கெம்ப் அல்லது முத்து அலங்காரத்திற்கு +₹350 சேரும்.`
        : `We customize bangle sizes 2.2 to 2.8 in Classic, Temple, and Floral styles, with optional Kemp or Pearl embellishments (+₹350 per piece). Available catalog shades include ${colours.join(', ')}.`,
      'studio-db'
    );
  }

  if (/(price|prices|cost|rate|விலை)/iu.test(question)) {
    const selection = products.slice(0, 5);
    return recordAndRespond(
      `${tamil ? 'தற்போதைய மாதிரி விலைகள்' : 'Current catalog prices'}: ${selection
        .map((product) => `${product.name} ₹${product.price.toLocaleString('en-IN')}`)
        .join('; ')}. ${
        tamil
          ? 'இறுதி விலையை ஸ்டுடியோ உறுதி செய்யும்.'
          : 'Final pricing is confirmed by the studio before preparation.'
      }`,
      'studio-db'
    );
  }

  const hits = products
    .filter((product) =>
      words.some((word) =>
        `${product.name} ${product.category} ${product.occasion} ${product.color} ${product.material} ${product.description}`
          .toLowerCase()
          .includes(word)
      )
    )
    .slice(0, 3);

  if (hits.length) {
    return recordAndRespond(
      `${tamil ? 'பட்டியலில் உள்ள வடிவங்கள்' : 'Matching catalog designs'}: ${hits
        .map(
          (product) =>
            `${product.name} (${product.category}, ${product.color}, stock ${product.stock}) — ₹${product.price.toLocaleString('en-IN')}`
        )
        .join('; ')}.`,
      'studio-db'
    );
  }

  if (faqMatches[0]?.score) {
    const faq = faqMatches[0].faq;
    return recordAndRespond(tamil && faq.answerTa ? faq.answerTa : faq.answer, 'studio-db');
  }

  const popular = products.slice(0, 3);
  return recordAndRespond(
    tamil
      ? `எங்கள் ஸ்டுடியோவில் ${products.length} கைவினை வடிவங்கள் உள்ளன — பிரபலமானவை: ${popular
          .map((p) => `${p.name} (₹${p.price.toLocaleString('en-IN')})`)
          .join(', ')}. குறிப்பிட்ட நிறம், அளவு அல்லது ஆன்லைன் வகுப்பு குறித்து கேளுங்கள்.`
      : `We craft ${products.length} bangles and hairpieces, led by ${popular
          .map((p) => `${p.name} (₹${p.price.toLocaleString('en-IN')})`)
          .join(', ')}. Ask about bangle sizes, saree color matching, silk-thread customization, or the online class.`,
    'studio-db'
  );
}
