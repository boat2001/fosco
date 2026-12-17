import { FilterPills } from '../../components/FilterPills.jsx';
import { useMemo } from 'react';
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

  const categories = useMemo(() => [...new Set((data || []).map((r) => r.category))], [data]);
  const shown = (data || []).filter(r => !category || r.category === category);
  const groups = category
    ? [[category, shown]]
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
          <FilterPills label="Resource category" options={categories} value={category} onChange={pick} />

          {error ? <Empty icon="alert" title="Online resources could not be loaded"><p>{error.message}</p></Empty>
            : loading ? <Skeletons count={6} />
              : shown.length === 0 ? (
                <Empty title="No online resources match">
                  <button type="button" className="lib-link" onClick={() => pick('')}>Show everything</button>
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
