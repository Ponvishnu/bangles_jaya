'use client';
import { useEffect } from 'react';import Link from 'next/link';
export default function ErrorPage({reset}:{error:Error&{digest?:string};reset:()=>void}){useEffect(()=>{},[]);return <div className="wrap error-page"><span className="eyebrow">A small pause</span><h1>That didn’t work.</h1><p>Please try again, or return to the home page.</p><div className="hero-actions" style={{justifyContent:'center'}}><button className="button" onClick={()=>reset()}>Try again</button><Link className="button secondary" href="/">Go home</Link></div></div>}
