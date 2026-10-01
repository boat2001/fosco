import { useEffect, useRef, useState } from 'react';
import LQIP from '../data/lqip.json';

/**
 * A drop-in <img> that holds its own average colour while the file is in
 * flight, so a photo fades up out of its own tone instead of popping in over
 * white. The colours come from scripts/extract-lqip.mjs — 2.4 KB gzipped for
 * every photograph on the site, which is why this is a colour and not a
 * base64 thumbnail.
 *
 * It renders a bare <img> with no wrapper, so it can replace any existing one
 * without changing layout.
 */
export function Img({ src, className = '', style, ...rest }) {
  const ref = useRef(null);
  const [loaded, setLoaded] = useState(false);

  // A cached image can finish before React attaches onLoad, which would
  // otherwise leave it stuck behind its placeholder colour.
  useEffect(() => {
    if (ref.current?.complete) setLoaded(true);
  }, [src]);

  const tint = LQIP[src];

  return (
    <img
      ref={ref}
      src={src}
      className={className}
      data-loaded={loaded}
      decoding="async"
      onLoad={() => setLoaded(true)}
      // A broken image must not sit under a coloured block forever.
      onError={() => setLoaded(true)}
      style={tint ? { backgroundColor: tint, ...style } : style}
      {...rest}
    />
  );
}
