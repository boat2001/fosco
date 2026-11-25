import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icons.jsx';
import { useAsync } from '../../hooks.js';
import { libraryApi } from '../api.js';
import { LibBanner, useLibraryMeta } from '../Chrome.jsx';
import { Empty, ResourceCard, Skeletons } from '../ui.jsx';

export default function Resources() {
  useLibraryMeta('Online Resources', 'Free databases, e-books, journals and teaching resources for teacher education, selected by the FOSCO Library.');
  const { data, loading, error } = useAsync(() => libraryApi.resources(), []);
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '';
  const [q, setQ] = useState('');

  const categories = useMemo(() => [...new Set((data || []).map((r) => r.category))], [data]);
  const shown = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return (data || []).filter((r) =>
      (!category || r.category === category)
      && terms.every((t) => `${r.name} ${r.subject} ${r.description} ${r.category}`.toLowerCase().includes(t)));
  }, [data, category, q]);

  const groups = category || q
    ? [[category || 'Matching resources', shown]]
    : categories.map((c) => [c, shown.filter((r) => r.category === c)]);

  const pick = (c) => {
    const next = new URLSearchParams(params);
    if (c) next.set('category', c);
    else next.delete('category');
    setParams(next, { replace: true });
  };

  return (
    <>
      <LibBanner title="Online Resources" crumbs={[{ label: 'Services' }, { label: 'Online Resources' }]} />

      <section className="section">
        <div className="container">
          <div className="lib-res-tools">
            <div className="lib-tabs" role="tablist" aria-label="Category">
              <button type="button" role="tab" aria-selected={!category} className={!category ? 'is-active' : ''} onClick={() => pick('')}>All</button>
              {categories.map((c) => (
                <button key={c} type="button" role="tab" aria-selected={category === c} className={category === c ? 'is-active' : ''} onClick={() => pick(c)}>{c}</button>
              ))}
            </div>
            <label className="lib-filter">
              <Icon name="search" size={17} />
              <span className="sr-only">Filter online resources</span>
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name or subject" />
            </label>
          </div>

          {error ? <Empty icon="alert" title="Online resources could not be loaded"><p>{error.message}</p></Empty>
            : loading ? <Skeletons count={6} />
              : shown.length === 0 ? (
                <Empty title="No online resources match">
                  <p>Try another word, or <button type="button" className="lib-link" onClick={() => { setQ(''); pick(''); }}>show everything</button>.</p>
                </Empty>
              ) : groups.filter(([, items]) => items.length).map(([name, items]) => (
                <div className="lib-res-group" key={name}>
                  <h2 className="lib-h2">{name} <small>{items.length}</small></h2>
                  <ul className="lib-res-grid">{items.map((r) => <li key={r.id}><ResourceCard resource={r} /></li>)}</ul>
                </div>
              ))}

        </div>
      </section>
    </>
  );
}
