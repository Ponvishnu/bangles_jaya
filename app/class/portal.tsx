'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, PlayCircle, Download, LogOut, LockKeyhole } from 'lucide-react';
import { ClassSubscribeButton } from './class-subscribe-button';

type Lesson = { id: number; title: string; description: string; videoUrl: string; materialUrl: string; order: number };
type Props = { lessons: Lesson[]; isSubscribed: boolean; subscriptionPrice: number; subscriptionDays: number; paymentEnabled: boolean };

export function ClassPortal({ lessons, isSubscribed, subscriptionPrice, subscriptionDays, paymentEnabled }: Props) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [user, setUser] = useState<any>(null);
  const [progress, setProgress] = useState<number[]>([]);
  const [subscribed, setSubscribed] = useState(isSubscribed);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  useEffect(() => {
    fetch('/api/class/session').then(r => r.json()).then(x => {
      if (x.user) { setUser(x.user); setProgress(x.user.progress || []); setSubscribed(Boolean(x.isSubscribed)); }
    });
  }, []);
  const pct = lessons.length ? Math.round(progress.length / lessons.length * 100) : 0;

  async function auth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError('');
    const f = new FormData(e.currentTarget);
    const r = await fetch('/api/class/auth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: mode, name: f.get('name'), email: f.get('email'), password: f.get('password') }) });
    const j = await r.json();
    if (!r.ok) setError(j.error);
    else { setUser({ name: j.name, email: f.get('email') }); router.push('/class'); }
    setBusy(false);
  }

  async function complete(id: number) {
    const r = await fetch('/api/class/complete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lessonId: id }) });
    const j = await r.json(); if (r.ok) setProgress(j.progress); else setError(j.error);
  }
  async function logout() {
    await fetch('/api/class/auth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'logout' }) });
    setUser(null); setProgress([]); setSubscribed(false);
  }

  return <section className="section class-portal" style={{ paddingTop: 5 }}>
    <div className="section-head"><div><span className="eyebrow">Your learning path</span><h2>Silk-thread bangle class</h2></div><a className="text-link" href="/class/materials-checklist.txt" download><Download size={15} style={{ verticalAlign: 'middle' }} /> Download materials list</a></div>
    {user ? <div className="panel class-student-card" style={{ marginBottom: 20 }}>
      <div className="class-student-head"><div><strong>Welcome, {user.name}</strong><p>{user.email}</p></div><button className="button secondary small" onClick={logout}><LogOut size={15} /> Sign out</button></div>
      <div className="class-progress-copy"><span>Your progress</span><strong>{subscribed ? pct + '% complete' : 'Preview access'}</strong></div>
      <div className="progress-track"><span style={{ width: subscribed ? pct + '%' : '5%' }} /></div>
      {!subscribed && <div className="class-subscription-row"><div><strong><LockKeyhole size={15} /> Full course is locked</strong><span>Subscribe to unlock all uploaded lessons and save course progress.</span></div><ClassSubscribeButton price={subscriptionPrice} days={subscriptionDays} enabled={paymentEnabled} /></div>}
    </div> : <div className="class-auth form-card" style={{ marginBottom: 25 }}>
      <div className="class-tabs"><button type="button" className={'button ' + (mode === 'signup' ? '' : 'secondary')} onClick={() => setMode('signup')}>Create student account</button><button type="button" className={'button ' + (mode === 'login' ? '' : 'secondary')} onClick={() => setMode('login')}>Sign in</button></div>
      <form onSubmit={auth}><div className="form-grid">{mode === 'signup' && <div className="field full"><label htmlFor="student-name">Your name</label><input id="student-name" name="name" required minLength={2} maxLength={100} autoComplete="name" /></div>}<div className="field full"><label htmlFor="student-email">Email</label><input id="student-email" name="email" required type="email" autoComplete="email" /></div><div className="field full"><label htmlFor="student-password">Password (at least 8 characters)</label><input id="student-password" name="password" required minLength={8} maxLength={100} type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></div></div>{error && <p className="field-error" role="alert">{error}</p>}<button className="button" disabled={busy} style={{ marginTop: 14, width: '100%' }}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create my student account' : 'Sign in to continue'}</button></form>
    </div>}
    <div className="lesson-list">{lessons.map((lesson, i) => {
      const done = progress.includes(lesson.id);
      return <article className="lesson-row lesson-row-animated" key={lesson.id} style={{ animationDelay: `${Math.min(i * 60, 360)}ms` }}><span className="lesson-icon">{subscribed && done ? <Check /> : subscribed ? <PlayCircle /> : <LockKeyhole />}</span><div className="lesson-copy"><h3>{String(i + 1).padStart(2, '0')} · {lesson.title}</h3><p>{lesson.description}</p>{lesson.videoUrl ? /\.(mp4|webm)(?:$|\?)/i.test(lesson.videoUrl) ? <video className="lesson-video" controls preload="metadata" playsInline src={lesson.videoUrl}>Your browser does not support embedded video.</video> : <a className="text-link" href={lesson.videoUrl} target="_blank" rel="noreferrer">Open class video →</a> : <span className="noindex">{subscribed ? 'The studio has not added this lesson video yet.' : user ? 'Subscribe to unlock this lesson video.' : 'Sign in and subscribe to unlock this lesson video.'}</span>}{subscribed && lesson.materialUrl && <a href={lesson.materialUrl} download className="text-link">Download lesson material →</a>}</div>{user && subscribed && <button className={'button ' + (done ? 'secondary ' : '') + 'small'} onClick={() => void complete(lesson.id)}>{done ? 'Completed' : 'Mark complete'}</button>}</article>;
    })}</div>
  </section>;
}
