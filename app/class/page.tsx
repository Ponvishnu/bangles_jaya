import { eq } from 'drizzle-orm';
import { getLessons, getSettings } from '@/lib/data';
import { readSession } from '@/lib/auth';
import { ensureDb, db } from '@/lib/db';
import { students } from '@/lib/db/schema';
import { getLanguage, messages } from '@/lib/i18n';
import { ClassPortal } from './portal';
import { LiveClassCard } from './live-class';
import { ClassVideoPreview } from './video-preview';

export const metadata = { title: 'Free Silk-Thread Bangle Class' };

async function hasActiveSubscription(studentId: number) {
  await ensureDb();
  const student = (await db.select().from(students).where(eq(students.id, studentId)).limit(1))[0];
  return Boolean(student?.subscriptionUntil && Date.parse(student.subscriptionUntil) > Date.now());
}

export default async function Class() {
  const [lessons, session, settings, lang] = await Promise.all([
    getLessons(),
    readSession(),
    getSettings(),
    getLanguage(),
  ]);
  const isStudent = session?.role === 'student' && Boolean(session.userId);
  let isSubscribed = false;
  if (isStudent && session.userId) {
    isSubscribed = await hasActiveSubscription(session.userId);
  }
  const visibleLessons = lessons.map((lesson) => ({
    ...lesson,
    videoUrl: isSubscribed ? lesson.videoUrl : '',
  }));
  let meetingUrl = '';
  try {
    const parsed = new URL(settings.classRoomUrl || '');
    if (parsed.protocol === 'https:') meetingUrl = parsed.toString();
  } catch {}
  const classStartsAt = settings.classStartsAt || '';
  const classTitle = settings.classTitle || 'Silk-thread bangle workshop';
  const price = Number(settings.classSubscriptionPrice) || 0;
  const days = Number(settings.classSubscriptionDays) || 30;
  const paymentEnabled = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  const tamil = lang === 'ta';

  return (
    <div className="wrap">
      <header className="page-hero">
        <span className="eyebrow">
          {tamil ? 'ஸ்டுடியோவின் இலவச வகுப்பு' : 'A free class from our studio'}
        </span>
        <h1>{messages[lang].classTitle}</h1>
        <p>
          {tamil
            ? 'இரண்டு நிமிட முன்னோட்டத்தைப் பாருங்கள். முழுப் பாடங்களையும் பார்த்து முன்னேற்றத்தைச் சேமிக்க உள்நுழையுங்கள்.'
            : 'Watch a two-minute preview. Sign in and subscribe to access the full workshop library and save your progress.'}
        </p>
      </header>
      <ClassVideoPreview
        isSubscribed={isSubscribed}
        isStudent={isStudent}
        price={price}
        days={days}
        paymentEnabled={paymentEnabled}
      />
      {meetingUrl && classStartsAt && (
        <LiveClassCard
          title={classTitle}
          startsAt={classStartsAt}
          roomUrl={meetingUrl}
          isStudent={isStudent}
        />
      )}
      <div className="class-banner" style={{ margin: '18px 0 30px' }}>
        <div>
          <span className="eyebrow">
            {tamil ? 'பட்டு நூல் வளையல் பயிற்சி' : 'Silk-thread bangle workshop'}
          </span>
          <h2>{tamil ? 'உங்களிடம் உள்ள பொருட்களுடன் தொடங்குங்கள்.' : 'Start with what you have.'}</h2>
          <p>
            {tamil
              ? 'எளிய பாடங்கள், பொருட்கள் பட்டியல் மற்றும் உங்கள் வேகத்தில் கற்கும் வசதி.'
              : 'Short lessons, a starter materials list, and room to learn at your own pace.'}
          </p>
        </div>
        <a className="button gold" href="#course">
          {tamil ? 'பாட வரிசையைப் பாருங்கள் ↓' : 'View lesson path ↓'}
        </a>
      </div>
      <div id="course">
        <ClassPortal
          lessons={visibleLessons}
          isSubscribed={isSubscribed}
          subscriptionPrice={price}
          subscriptionDays={days}
          paymentEnabled={paymentEnabled}
        />
      </div>
    </div>
  );
}
