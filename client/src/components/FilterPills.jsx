import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icons.jsx';
import './FilterPills.css';

export function FilterPills({ label, options, value, onChange, format = x => x }) {
  const track = useRef(null);
  const [edges, setEdges] = useState([false, false]);
  useEffect(() => {
    const el = track.current;
    function update() {
      setEdges([el.scrollLeft > 1, el.scrollLeft + el.clientWidth < el.scrollWidth - 1]);
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    observer.observe(el.firstElementChild);
    el.addEventListener('scroll', update);
    return () => { observer.disconnect(); el.removeEventListener('scroll', update); };
  }, []);
  const arrow = dir => <button type="button" className="pill-arrow" disabled={!edges[dir < 0 ? 0 : 1]}
    aria-label={dir < 0 ? 'Scroll filters left' : 'Scroll filters right'}
    onClick={() => track.current.scrollBy({ left: dir * track.current.clientWidth * .75 })}>
    <Icon name="chevronRight" size={16} />
  </button>;
  const choices = [...new Set(options.map(o => o?.value ?? o).filter(Boolean).map(String))];
  if (value && !choices.includes(value)) choices.unshift(value);
  return <div className="pill-bar" role="group" aria-label={label}>
    {edges.some(Boolean) && arrow(-1)}
    <div className="pill-track" ref={track}>
      <div>{['', ...choices].map(key =>
        <button key={key} type="button" aria-pressed={value === key} onClick={event => {
          event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          onChange(key);
        }}>{format(key || 'All')}</button>
      )}</div>
    </div>
    {edges.some(Boolean) && arrow(1)}
  </div>;
}
