import { useState } from 'react';
import { api } from '../api.js';
import { useAsync, useDocumentMeta } from '../hooks.js';
import { parseSqlTime } from '../time.js';
import { Icon } from '../components/Icons.jsx';
import { PageBanner, Loading, ErrorState } from '../components/common.jsx';

const longDate = (d) =>
  d ? d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';

export default function Notices() {
  useDocumentMeta(
    'Notices',
    'The official noticeboard of Foso College of Education — academic, examination, fees, hostel and SRC notices.'
  );

  const [category, setCategory] = useState('All');
  const { data, loading, error } = useAsync(() => api.notices({ limit: 100, category }), [category]);

  const items = data?.items || [];

  // Grouped by the day they were posted, so the archive reads as a diary.
  const groups = items.reduce((acc, notice) => {
    const posted = parseSqlTime(notice.created_at);
    const key = posted ? posted.toDateString() : 'Undated';
    (acc[key] = acc[key] || { label: longDate(posted) || 'Undated', items: [] }).items.push(notice);
    return acc;
  }, {});

  return (
    <>
      <PageBanner
        title="Notices"
        crumbs={[{ label: 'Notices' }]}
      />

      <section className="section">
        <div className="container container--narrow">
          <div className="filter-bar">
            {['All', 'Academic', 'Examinations', 'Fees', 'Health', 'Hostel', 'SRC', 'Sports', 'General'].map((c) => (
              <button key={c} aria-pressed={category === c} onClick={() => setCategory(c)}>
                {c}
              </button>
            ))}
          </div>

          {loading && <Loading rows={6} />}
          {error && <ErrorState error={error} />}

          {!loading && !error && items.length === 0 && (
            <div className="empty-state">
              <p>No notices under {category === 'All' ? 'the noticeboard' : category} at the moment.</p>
            </div>
          )}

          {!loading && !error && Object.entries(groups).map(([key, group]) => (
            <div className="notice-day" key={key}>
              <h2 className="notice-day__label">{group.label}</h2>
              <div className="today-feed">
                {group.items.map((n) => (
                  <article className="noticeboard" key={n.id} data-urgent={n.urgent || undefined}>
                    <div className="noticeboard__meta">
                      <span className="noticeboard__cat" data-cat={n.category}>{n.category}</span>
                      {n.source && <span className="noticeboard__source">{n.source}</span>}
                      {n.audience && n.audience !== 'Everyone' && (
                        <span className="noticeboard__audience">{n.audience}</span>
                      )}
                    </div>
                    <h3 className="noticeboard__title">
                      {n.urgent && <Icon name="alert" size={16} />}
                      {n.title}
                    </h3>
                    {n.body && <p className="noticeboard__body">{n.body}</p>}
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
