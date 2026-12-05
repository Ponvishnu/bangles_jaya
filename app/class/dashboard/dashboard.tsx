'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

type DashboardData = { user: { name: string; email: string; progress: number[] } | null; lessons: { id: number; title: string; description: string; videoUrl: string; materialUrl: string; order: number }[] };

export function ClassDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [message, setMessage] = useState('');
  const router = useRouter();
  useEffect(() => { fetch('/api/class/session').then(response => response.json()).then(setData); }, []);
  if (!data) return <div className="loading-state">Loading your learning space…</div>;
  if (!data.user) return <div className="page-hero"><h1>Sign in to your class</h1><Link className="button" href="/class">Go to the free class</Link></div>;

  const completed = data.user.progress;
  const percent = data.lessons.length ? Math.round(completed.length / data.lessons.length * 100) : 0;
  async function markComplete(lessonId: number) {
    const response = await fetch('/api/class/complete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lessonId }) });
    const result = await response.json();
    if (response.ok) setData(current => current?.user ? { ...current, user: { ...current.user, progress: result.progress } } : current);
    else setMessage(result.error || 'Could not update your progress.');
  }
  async function signOut() { await fetch('/api/class/auth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'logout' }) }); router.push('/class'); }

  return <section className="section"><div className="admin-heading"><div><span className="eyebrow">Student dashboard</span><h1 style={{ fontSize: '3rem' }}>Vanakkam, {data.user.name}.</h1><p style={{ color: 'var(--rose-grey)' }}>Pick up where you left off in the silk-thread bangle course.</p></div><button className="button secondary small" onClick={signOut}>Sign out</button></div>
    <div className="panel" style={{ margin: '22px 0' }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><strong>Course progress</strong><strong>{percent}%</strong></div><div className="progress-track" style={{ marginTop: 10 }}><span style={{ width: `${percent}%` }} /></div></div>
    {message && <p className="field-error" role="alert">{message}</p>}
    <div className="lesson-list">{data.lessons.map((lesson, index) => { const done = completed.includes(lesson.id); const isFile = /\.(mp4|webm)(?:$|\?)/i.test(lesson.videoUrl); return <article className="lesson-row dashboard-lesson" key={lesson.id}><span className="lesson-icon">{done ? '✓' : index + 1}</span><div className="lesson-copy"><h3>{lesson.title}</h3><p>{lesson.description}</p>{lesson.videoUrl ? isFile ? <video className="lesson-video" controls preload="metadata" playsInline src={lesson.videoUrl}>Your browser does not support embedded video.</video> : <a className="text-link" href={lesson.videoUrl} target="_blank" rel="noreferrer">Open class video →</a> : <span className="noindex">The studio has not added this lesson video yet.</span>}{lesson.materialUrl && <a className="text-link" href={lesson.materialUrl} download>Download lesson material →</a>}</div><button className={`button ${done ? 'secondary' : ''} small`} onClick={() => markComplete(lesson.id)}>{done ? 'Completed' : 'Mark complete'}</button></article>; })}</div>
    <Link href="/class" className="button" style={{ marginTop: 20 }}>Course overview</Link>
  </section>;
}
