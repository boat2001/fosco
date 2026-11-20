/**
 * A solid green round badge set over a photograph, matching the "Years" badge:
 * a small spaced caption over a bold word.
 */
export function Stamp({ label, className = '' }) {
  const [first, ...rest] = label.split(' ');

  return (
    <div className={`stamp ${className}`.trim()} role="img" aria-label={label}>
      {rest.length > 0 && <span>{first}</span>}
      <b>{rest.length > 0 ? rest.join(' ') : first}</b>
    </div>
  );
}
