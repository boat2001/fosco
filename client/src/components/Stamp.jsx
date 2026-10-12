import { useId } from 'react';

/**
 * A round green ink stamp, set at an angle over a photograph: a word or two
 * across the middle, and a line of text running around the ring.
 */
export function Stamp({ label, ring, className = '' }) {
  const id = useId().replace(/:/g, '');
  const [first, ...rest] = label.split(' ');

  return (
    <svg className={`stamp ${className}`.trim()} viewBox="0 0 200 200" role="img" aria-label={label}>
      <defs>
        <path id={`${id}-ring`} d="M100,100 m-72,0 a72,72 0 1,1 144,0 a72,72 0 1,1 -144,0" />
      </defs>
      <circle cx="100" cy="100" r="96" className="stamp__fill" />
      <circle cx="100" cy="100" r="92" className="stamp__line stamp__line--bold" />
      <circle cx="100" cy="100" r="86" className="stamp__line" />
      <circle cx="100" cy="100" r="56" className="stamp__line" />
      <text className="stamp__ring">
        <textPath href={`#${id}-ring`} startOffset="0" textLength="440" lengthAdjust="spacing">{ring}</textPath>
      </text>
      <text x="100" y={rest.length ? 94 : 107} textAnchor="middle" className="stamp__label">{first}</text>
      {rest.length > 0 && <text x="100" y="120" textAnchor="middle" className="stamp__label stamp__label--big">{rest.join(' ')}</text>}
      <text x="100" y="142" textAnchor="middle" className="stamp__star">★ ★ ★</text>
    </svg>
  );
}
