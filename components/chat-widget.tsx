'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MessageCircle, RotateCcw, Send, Sparkles, X } from 'lucide-react';

type Message = {
  id?: string | number;
  role: 'bot' | 'you';
  text: string;
  createdAt?: string;
  error?: boolean;
};
type Suggestion = { en: string; ta: string; prompt: string };

const defaultSuggestions: Suggestion[] = [
  { en: 'Bridal sets', ta: 'மணப்பெண் வளையல்', prompt: 'Show me your bridal bangle sets.' },
  { en: 'Hairpins & combs', ta: 'கூந்தல் அலங்காரம்', prompt: 'Show me your hairpins and hair accessories.' },
  { en: 'Match colours', ta: 'நிறம் பொருத்த', prompt: 'Help me match bangle colours to my saree.' },
  { en: 'Custom bangle', ta: 'தனிப்பயன் வளையல்', prompt: 'I want to customize a bridal bangle.' },
  { en: 'Online class', ta: 'ஆன்லைன் வகுப்பு', prompt: 'Tell me about the silk-thread bangle class.' },
];

const defaultWelcome = {
  en: 'Vanakkam ✨ I am your Bangles Assistant. Ask about bangles, hairpins, custom sizing, or online classes.',
  ta: 'வணக்கம் ✨ நான் உங்கள் வளையல் உதவியாளர். வளையல்கள், கூந்தல் அலங்காரம், தனிப்பயன் அளவு அல்லது ஆன்லைன் வகுப்புகள் பற்றி கேளுங்கள்.',
};

function formatTime(iso?: string) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function ChatWidget() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [showTeaser, setShowTeaser] = useState(false);
  const [hasOffers, setHasOffers] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [question, setQuestion] = useState('');
  const [lang, setLang] = useState<'en' | 'ta'>('en');
  const [whatsapp, setWhatsapp] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [providerLabel, setProviderLabel] = useState<'gemini' | 'openai' | 'studio-db'>('studio-db');
  const [aiName, setAiName] = useState({ en: 'Bangles Assistant · Style Concierge', ta: 'வளையல் உதவியாளர் · வடிவமைப்பு தோழி' });
  const [welcome, setWelcome] = useState(defaultWelcome);
  const [suggestions, setSuggestions] = useState<Suggestion[]>(defaultSuggestions);
  const [messages, setMessages] = useState<Message[]>([{ role: 'bot', text: defaultWelcome.en }]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastFailedQuestion, setLastFailedQuestion] = useState('');
  const [customMode, setCustomMode] = useState(false);
  const [customMessage, setCustomMessage] = useState('');
  const [handoffUrl, setHandoffUrl] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const readLang = () => (document.cookie.includes('jaya-lang=ta') ? 'ta' : 'en');
    const initialLang = readLang();
    setLang(initialLang);

    let activeSession = '';
    try {
      activeSession = localStorage.getItem('jaya-chat-session') || '';
      if (!activeSession || activeSession.length < 8) {
        activeSession = `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem('jaya-chat-session', activeSession);
      }
      setSessionId(activeSession);
    } catch {
      activeSession = `chat_${Date.now().toString(36)}`;
      setSessionId(activeSession);
    }

    const loadSettingsAndHistory = async () => {
      let resolvedWelcome = defaultWelcome;
      try {
        const res = await fetch('/api/settings');
        if (res.ok) {
          const settings = await res.json();
          if (settings.aiEnabled === false) setEnabled(false);
          else setEnabled(true);
          setHasOffers(Array.isArray(settings.adminOffers) && settings.adminOffers.length > 0);
          const resolvedWa = settings.whatsappOwnerNumber || settings.ownerWhatsapp || '';
          if (resolvedWa) setWhatsapp(resolvedWa);
          if (settings.aiName || settings.aiNameTa) {
            setAiName({
              en: settings.aiName === 'AI Jackpot · Style Concierge' ? 'Bangles Assistant · Style Concierge' : (settings.aiName || 'Bangles Assistant · Style Concierge'),
              ta: settings.aiNameTa === 'AI ஜாக்பாட் · வடிவமைப்பு தோழி' ? 'வளையல் உதவியாளர் · வடிவமைப்பு தோழி' : (settings.aiNameTa || 'வளையல் உதவியாளர் · வடிவமைப்பு தோழி'),
            });
          }
          resolvedWelcome = {
            en: settings.aiWelcome?.includes('I am AI Jackpot') ? defaultWelcome.en : (settings.aiWelcome || defaultWelcome.en),
            ta: settings.aiWelcomeTa?.includes('AI ஜாக்பாட்') ? defaultWelcome.ta : (settings.aiWelcomeTa || defaultWelcome.ta),
          };
          setWelcome(resolvedWelcome);
          if (Array.isArray(settings.aiSuggestions) && settings.aiSuggestions.length) {
            setSuggestions(settings.aiSuggestions);
          }
        }
      } catch {}

      if (activeSession) {
        setLoadingHistory(true);
        try {
          const histRes = await fetch(`/api/chat?sessionId=${encodeURIComponent(activeSession)}`, {
            cache: 'no-store',
          });
          if (histRes.ok) {
            const hist = await histRes.json();
            if (hist.providerMode) setProviderLabel(hist.providerMode);
            if (Array.isArray(hist.messages) && hist.messages.length > 0) {
              setMessages([
                { role: 'bot', text: resolvedWelcome[readLang()] },
                ...hist.messages,
              ]);
              return;
            }
          }
        } catch {}
        finally {
          setLoadingHistory(false);
        }
      }
      setMessages([{ role: 'bot', text: resolvedWelcome[readLang()] }]);
    };

    void loadSettingsAndHistory();

    const onOpen = () => setOpen(true);
    const onLanguageChange = () => {
      const nextLang = readLang();
      setLang(nextLang);
      setMessages((current) =>
        current.length <= 1 ? [{ role: 'bot', text: welcome[nextLang] }] : current
      );
    };

    window.addEventListener('open-chat', onOpen);
    window.addEventListener('language-changed', onLanguageChange);
    return () => {
      window.removeEventListener('open-chat', onOpen);
      window.removeEventListener('language-changed', onLanguageChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('chat-open-change', { detail: open }));
  }, [open]);

  useEffect(() => {
    const showTimer = window.setTimeout(() => setShowTeaser(true), 4_200);
    const hideTimer = window.setTimeout(() => setShowTeaser(false), 9_200);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, busy, loadingHistory]);

  if (path.startsWith('/admin') || path.startsWith('/class/dashboard') || !enabled) return null;

  async function resetConversation() {
    if (busy) return;
    if (sessionId) {
      await fetch(`/api/chat?sessionId=${encodeURIComponent(sessionId)}`, { method: 'DELETE' }).catch(() => {});
    }
    setLastFailedQuestion('');
    setCustomMode(false);
    setHandoffUrl('');
    setMessages([{ role: 'bot', text: welcome[lang], createdAt: new Date().toISOString() }]);
  }

  async function ask(text = question, skipUserAppend = false) {
    const clean = text.trim();
    if (!clean || busy) return;
    const nowIso = new Date().toISOString();
    if (!skipUserAppend) {
      setMessages((items) => [...items, { role: 'you', text: clean, createdAt: nowIso }]);
      setQuestion('');
    }
    setLastFailedQuestion('');

    if (/(custom|customi[sz]|personalized|தனிப்பயன்|விருப்ப)/i.test(clean) && clean.length < 48) {
      setCustomMode(true);
      setMessages((items) => [
        ...items,
        {
          role: 'bot',
          createdAt: new Date().toISOString(),
          text:
            lang === 'ta'
              ? 'உங்கள் பெயர், தொடர்பு மற்றும் வடிவ விவரங்களை கீழே பகிருங்கள். கோரிக்கை உரிமையாளர் ஸ்டுடியோவில் சேமிக்கப்படும்.'
              : 'Share your contact and design details below. Your request will be saved in the owner studio.',
        },
      ]);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question: clean, lang, sessionId }),
      });
      const result = await response.json();
      if (!response.ok) {
        setLastFailedQuestion(clean);
        setMessages((items) => [
          ...items,
          {
            role: 'bot',
            error: true,
            createdAt: new Date().toISOString(),
            text:
              result.error ||
              (lang === 'ta'
                ? 'தற்போது பதில் பெற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
                : 'Could not reach your Bangles Assistant right now. Tap Retry to send again.'),
          },
        ]);
        return;
      }
      setMessages((items) => [
        ...items,
        {
          id: result.id,
          role: 'bot',
          createdAt: result.createdAt || new Date().toISOString(),
          text:
            result.answer ||
            (lang === 'ta'
              ? 'பதில் தயாராகவில்லை. வேறு கேள்வி கேளுங்கள்.'
              : 'No response returned. Please try another question.'),
        },
      ]);
    } catch {
      setLastFailedQuestion(clean);
      setMessages((items) => [
        ...items,
        {
          role: 'bot',
          error: true,
          createdAt: new Date().toISOString(),
          text:
            lang === 'ta'
              ? 'இணைய இணைப்பில் சிக்கல் உள்ளது. மீண்டும் முயற்சிக்கவும்.'
              : 'Connection interrupted while fetching a reply. Tap Retry below.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function submitCustom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setCustomMessage('');
    const form = new FormData(event.currentTarget);
    const body = {
      name: form.get('name'),
      phone: form.get('phone'),
      email: form.get('email'),
      address: form.get('address'),
      notes: form.get('notes'),
    };
    try {
      const response = await fetch('/api/custom-order', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save your custom request.');
      setCustomMessage(`Saved as request #${result.id}. The studio will follow up using your contact details.`);
      setMessages((items) => [
        ...items,
        {
          role: 'bot',
          createdAt: new Date().toISOString(),
          text: `Your custom request #${result.id} is saved in the owner studio.`,
        },
      ]);
      const number = result.ownerWhatsapp || whatsapp;
      if (number) {
        setHandoffUrl(
          `https://wa.me/${number}?text=${encodeURIComponent(
            `Custom bangle request #${result.id}\n${String(body.name)} · ${String(body.phone)}\n${String(body.notes)}`
          )}`
        );
      }
      event.currentTarget.reset();
      setCustomMode(false);
    } catch (error) {
      setCustomMessage(error instanceof Error ? error.message : 'Could not save your request.');
    } finally {
      setBusy(false);
    }
  }

  const waText = encodeURIComponent(
    lang === 'ta'
      ? 'வணக்கம், வளையல் பற்றி கேட்க விரும்புகிறேன்.'
      : 'Vanakkam, I have a question about your bangles.'
  );

  return (
    <div className={`chat-wrap ${path.startsWith('/product/') ? 'chat-with-custom-bar' : ''}`}>
      <AnimatePresence>
        {showTeaser && !open && !hasOffers && (
          <motion.button
            type="button"
            className="chat-teaser"
            onClick={() => {
              setShowTeaser(false);
              setOpen(true);
            }}
            initial={reduced ? false : { opacity: 0, y: 10, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 7, scale: 0.96 }}
          >
            <span className="chat-teaser-spark"><Sparkles size={14} /></span>
            <span>
              <strong>{lang === 'ta' ? 'வணக்கம், நான் உங்கள் வளையல் உதவியாளர்' : 'Hi, I’m your Bangles Assistant'}</strong>
              <small>{lang === 'ta' ? 'உங்கள் மனதில் என்ன வடிவம் இருக்கிறது?' : 'What idea is on your mind?'}</small>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
      <button
        className={`chat-launch ${open ? 'is-open' : ''}`}
        onClick={() => {
          setShowTeaser(false);
          setOpen((value) => !value);
        }}
        aria-label={open ? 'Close Bangles Assistant' : 'Open Bangles Assistant'}
        aria-expanded={open}
      >
        {open ? (
          <X size={21} />
        ) : (
          <Image className="chat-brand-emblem" src="/jaya-logo.webp" alt="" width={34} height={34} unoptimized />
        )}
        <span className="chat-launch-label">
          {open ? (lang === 'ta' ? 'மூடு' : 'Close') : (lang === 'ta' ? 'உதவி' : 'Assistant')}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.section
            className="chat-panel"
            aria-label="Bangles Assistant"
            initial={{ opacity: 0, scale: reduced ? 1 : 0.86, y: reduced ? 0 : 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: reduced ? 1 : 0.92, y: 10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 29 }}
          >
            <header className="chat-header">
              <span className="chat-logo" style={{ overflow: 'hidden', padding: 0 }}>
                <Image className="chat-brand-emblem" src="/jaya-logo.webp" alt="" width={40} height={40} unoptimized />
              </span>
              <div>
                <strong>{lang === 'ta' ? aiName.ta : aiName.en}</strong>
                <small style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Sparkles size={11} />{' '}
                  {providerLabel === 'studio-db'
                    ? lang === 'ta'
                      ? 'நேரடி கடை & வகுப்பு தகவல்'
                      : 'Live catalog & class concierge'
                    : lang === 'ta'
                      ? 'AI + நேரடி ஸ்டுடியோ தகவல்'
                      : 'AI + Live catalog concierge'}
                </small>
              </div>
              <div style={{ display: 'inline-flex', gap: 4 }}>
                <button
                  type="button"
                  onClick={() => void resetConversation()}
                  aria-label={lang === 'ta' ? 'புதிய உரையாடல்' : 'Start new conversation'}
                  title={lang === 'ta' ? 'புதிய உரையாடல்' : 'New chat'}
                >
                  <RotateCcw size={15} />
                </button>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close chat">
                  <X size={18} />
                </button>
              </div>
            </header>

            <div className="chat-messages" ref={listRef} aria-live="polite">
              {loadingHistory && (
                <div className="chat-bubble bot">
                  {lang === 'ta' ? 'முந்தைய செய்திகள் ஏற்றப்படுகின்றன…' : 'Loading previous messages…'}
                </div>
              )}
              {messages.map((message, index) => (
                <motion.div
                  key={`${message.id || index}-${message.role}`}
                  className={`chat-bubble ${message.role}${message.error ? ' is-error' : ''}`}
                  initial={reduced ? false : { opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                >
                  <p style={{ margin: 0 }}>{message.text}</p>
                  {message.createdAt && (
                    <time className="chat-time" dateTime={message.createdAt}>
                      {formatTime(message.createdAt)}
                    </time>
                  )}
                </motion.div>
              ))}
              {busy && (
                <div className="chat-bubble bot chat-typing" aria-label="Typing">
                  <i />
                  <i />
                  <i />
                </div>
              )}
            </div>

            {lastFailedQuestion && !busy && (
              <div className="chat-retry-bar" role="alert">
                <span>{lang === 'ta' ? 'செய்தி அனுப்ப முடியவில்லை' : 'Message failed to send'}</span>
                <button
                  type="button"
                  className="button secondary small"
                  onClick={() => void ask(lastFailedQuestion, true)}
                >
                  {lang === 'ta' ? 'மீண்டும் முயற்சி' : 'Retry'}
                </button>
              </div>
            )}

            {customMode && (
              <form className="chat-custom-form" onSubmit={submitCustom}>
                <strong>{lang === 'ta' ? 'தனிப்பயன் வடிவக் கோரிக்கை' : 'Custom design request'}</strong>
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  placeholder={lang === 'ta' ? 'உங்கள் பெயர்' : 'Your name'}
                  aria-label="Your name"
                />
                <input
                  name="phone"
                  required
                  type="tel"
                  inputMode="tel"
                  minLength={8}
                  maxLength={20}
                  autoComplete="tel"
                  placeholder={lang === 'ta' ? 'தொலைபேசி / வாட்ஸ்அப்' : 'Phone / WhatsApp'}
                  aria-label="Phone or WhatsApp"
                />
                <input
                  name="email"
                  required
                  type="email"
                  autoComplete="email"
                  placeholder={lang === 'ta' ? 'மின்னஞ்சல்' : 'Email'}
                  aria-label="Email"
                />
                <textarea
                  name="address"
                  required
                  minLength={8}
                  maxLength={500}
                  autoComplete="street-address"
                  placeholder={lang === 'ta' ? 'டெலிவரி முகவரி' : 'Delivery address'}
                  aria-label="Delivery address"
                />
                <textarea
                  name="notes"
                  required
                  minLength={8}
                  maxLength={1000}
                  placeholder={
                    lang === 'ta'
                      ? 'உடை நிறம், அளவு, நிகழ்வு தேதி'
                      : 'Outfit colours, size, event date and design details'
                  }
                  aria-label="Customization details"
                />
                {customMessage && <small role="status">{customMessage}</small>}
                <button className="button small" disabled={busy}>
                  {busy ? 'Saving request…' : 'Send custom request'}
                </button>
              </form>
            )}

            {handoffUrl && (
              <a className="chat-wa" href={handoffUrl} target="_blank" rel="noreferrer">
                Send request details by WhatsApp <MessageCircle size={15} />
              </a>
            )}

            {messages.length < 4 && (
              <div className="quick-replies">
                {suggestions.map((item) => (
                  <button key={item.en} onClick={() => void ask(item.prompt)}>
                    {lang === 'ta' ? item.ta : item.en}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void ask();
              }}
            >
              <input
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder={lang === 'ta' ? 'எதையும் கேளுங்கள்…' : 'Ask your Bangles Assistant…'}
                aria-label="Ask a question"
              />
              <button aria-label="Send message" disabled={busy}>
                <Send size={17} />
              </button>
            </form>

            {whatsapp ? (
              <a
                className="chat-wa"
                href={`https://wa.me/${whatsapp}?text=${waText}`}
                target="_blank"
                rel="noreferrer"
              >
                {lang === 'ta' ? 'வாட்ஸ்அப் உதவி (விருப்பம்)' : 'Optional WhatsApp support'}{' '}
                <MessageCircle size={15} />
              </a>
            ) : (
              <Link className="chat-wa" href="/contact">
                {lang === 'ta' ? 'ஸ்டுடியோவைத் தொடர்புகொள்ளுங்கள்' : 'Studio contact & inquiries'}{' '}
                <MessageCircle size={15} />
              </Link>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
