'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
export function LiveClassCard({ title, startsAt, roomUrl, isStudent }: { title: string; startsAt: string; roomUrl: string; isStudent: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { const update = () => setNow(Date.now()); update(); const timer = window.setInterval(update, 30_000); return () => window.clearInterval(timer); }, []);
  const start = new Date(startsAt);
  if (!Number.isFinite(start.getTime()) || !roomUrl || now === null) return null;
  const minutesUntil = (start.getTime() - now) / 60_000;
  if (minutesUntil <= -180) return null;
  const canJoin = isStudent && minutesUntil <= 15;
  const displayTime = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'full', timeStyle: 'short' }).format(start);
  return <section className="class-live-card"><span className="class-live-icon">✦</span><div><span className="eyebrow">{minutesUntil <= 15 ? 'Live class access' : 'Next online class'}</span><h2>{title || 'Silk-thread bangle workshop'}</h2><p>{displayTime} · India time</p><span className="class-live-note">{canJoin ? 'Your class room is ready.' : isStudent ? 'The secure join link opens 15 minutes before class.' : 'Sign in near the class start time to join the live session.'}</span></div>{canJoin ? <a className="button" href={roomUrl} target="_blank" rel="noreferrer">Join live class →</a> : <Link className="button secondary" href="#course">{isStudent ? 'View lesson path' : 'Sign in to class'}</Link>}</section>;
}
