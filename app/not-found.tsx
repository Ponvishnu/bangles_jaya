import Link from 'next/link';
export default function NotFound(){return <div className="wrap error-page"><span className="eyebrow">A little detour</span><h1>We couldn’t find that piece.</h1><p>The page may have moved, or the link may be out of date.</p><Link className="button" href="/">Return to the studio</Link></div>}
