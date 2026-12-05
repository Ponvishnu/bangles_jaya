import { ClassSubscribeButton } from './class-subscribe-button';
import { ScrollReveal, StaggerReveal } from '@/components/motion-effects';

const videos = [
  { id: 'WbZldNuprEs', title: 'Free two-minute bangle-making preview' },
  { id: '33b7V1qVHK0', title: 'Silk-thread bangle workshop lesson' },
  { id: 'j1CN4V4AVr4', title: 'Handcrafted bangle design lesson' },
];

export function ClassVideoPreview({
  isSubscribed,
  isStudent,
  price,
  days,
  paymentEnabled,
}: {
  isSubscribed: boolean;
  isStudent: boolean;
  price: number;
  days: number;
  paymentEnabled: boolean;
}) {
  return (
    <section className="class-video-section" aria-label="Class video previews">
      <ScrollReveal>
        <div className="section-head">
          <div>
            <span className="eyebrow">Watch and learn</span>
            <h2>From our bangle studio</h2>
          </div>
          <p>Start with a short preview, then sign in with an active subscription for the full lessons.</p>
        </div>
        <article className="class-video-card class-video-featured">
          <div className="class-video-frame">
            <iframe
              src={'https://www.youtube-nocookie.com/embed/' + videos[0].id + '?start=0&end=120&rel=0'}
              title={videos[0].title}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; compute-pressure"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
          <div>
            <span className="eyebrow">Free preview · 2 minutes</span>
            <h3>{videos[0].title}</h3>
            <p>Preview the making process before joining the complete class.</p>
          </div>
        </article>
      </ScrollReveal>
      {isSubscribed ? (
        <div className="class-video-grid">
          {videos.slice(1).map((video, idx) => (
            <StaggerReveal key={video.id} delay={idx * 0.08}>
              <article className="class-video-card">
                <div className="class-video-frame">
                  <iframe
                    src={'https://www.youtube-nocookie.com/embed/' + video.id + '?rel=0'}
                    title={video.title}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; compute-pressure"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                </div>
                <div>
                  <span className="eyebrow">Subscriber lesson</span>
                  <h3>{video.title}</h3>
                </div>
              </article>
            </StaggerReveal>
          ))}
        </div>
      ) : (
        <ScrollReveal delay={0.08}>
          <div className="class-locked-card">
            <div>
              <span className="eyebrow">Full class access</span>
              <h3>Continue learning with the studio.</h3>
              <p>
                Create a student account, sign in, and subscribe to unlock the complete lessons and progress
                tracking.
              </p>
            </div>
            {isStudent ? (
              <ClassSubscribeButton price={price} days={days} enabled={paymentEnabled} />
            ) : (
              <a className="button" href="#course">
                Create an account to join →
              </a>
            )}
          </div>
        </ScrollReveal>
      )}
    </section>
  );
}
