import Image from 'next/image';

export default function Loading() {
  return (
    <div className="flower-loader" role="status" aria-label="Loading the studio">
      <span>
        <Image src="/brand-emblem.svg" alt="" width={46} height={46} priority />
      </span>
      <p>Preparing something lovely…</p>
    </div>
  );
}
