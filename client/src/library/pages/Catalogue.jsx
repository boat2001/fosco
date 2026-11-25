import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icons.jsx';
import { useAsync } from '../../hooks.js';
import { libraryApi } from '../api.js';
import { to } from '../base.js';
import { LibBanner, useLibraryMeta, useSettings } from '../Chrome.jsx';
import { Availability, BookCard, BookCover, Empty, formatDate, Skeletons } from '../ui.jsx';
import { BorrowDialog, canBorrow } from './Borrow.jsx';

const PAGE = 20;
const SORTS = [
  ['relevance', 'Best match'],
  ['newest', 'Newest additions'],
  ['title', 'Title A–Z'],
  ['author', 'Author A–Z'],
  ['year', 'Publication year'],
];
const FACETS = [
  ['format', 'Format'],
  ['collection', 'Collection'],
  ['subject', 'Subject'],
];

function Facet({ name, label, options, value, onChange }) {
  const [all, setAll] = useState(false);
  if (!options?.length && !value) return null;
  const shown = all ? options : options.slice(0, 6);
  return (
    <fieldset className="lib-facet">
      <legend>{label}</legend>
      {value && (
        <button type="button" className="lib-facet__clear" onClick={() => onChange(name, '')}>
          <Icon name="close" size={12} /> Clear {label.toLowerCase()}
        </button>
      )}
      <ul>
        {shown.map((o) => (
          <li key={o.value}>
            <label className={value === o.value ? 'is-on' : ''}>
              <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(name, o.value)} />
              <span>{o.value}</span>
              <small>{o.count}</small>
            </label>
          </li>
        ))}
      </ul>
      {options.length > 6 && (
        <button type="button" className="lib-facet__more" onClick={() => setAll((v) => !v)}>
          {all ? 'Show fewer' : `Show all ${options.length}`}
        </button>
      )}
    </fieldset>
  );
}

function ResultRow({ book }) {
  return (
    <li className="lib-result">
      <BookCover book={book} size="sm" />
      <div className="lib-result__body">
        <span className="lib-book__format">{book.format}{book.edition ? ` · ${book.edition}` : ''}</span>
        <h3>
          <Link to={to(`/catalogue/${book.id}`)}>{book.title}</Link>
          {book.subtitle && <span className="lib-result__sub">: {book.subtitle}</span>}
        </h3>
        <p className="lib-result__meta">
          {[book.authors, book.publisher, book.year].filter(Boolean).join(' · ')}
        </p>
        <p className="lib-result__where">
          {book.call_number && <span className="lib-callno" title="Call number">{book.call_number}</span>}
          <span>{book.collection}</span>
          <Availability book={book} />
        </p>
      </div>
    </li>
  );
}

export function Catalogue() {
  useLibraryMeta('Books Catalogue', 'Search the FOSCO Library catalogue by title, author, subject, ISBN or call number.');
  const { settings } = useSettings();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [draft, setDraft] = useState(q);
  const [showFilters, setShowFilters] = useState(false);
  useEffect(() => setDraft(q), [q]);

  const query = {
    q,
    format: params.get('format') || '',
    collection: params.get('collection') || '',
    subject: params.get('subject') || '',
    available: params.get('available') || '',
    sort: params.get('sort') || '',
    offset: Number(params.get('offset')) || 0,
    limit: PAGE,
  };
  const key = params.toString();
  const { data, loading, error } = useAsync(() => libraryApi.books(query), [key]);

  const set = (name, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== 'offset') next.delete('offset');
    setParams(next);
  };
  const submit = (e) => {
    e.preventDefault();
    set('q', draft.trim());
  };
  const active = FACETS.filter(([f]) => query[f]).map(([f]) => [f, query[f]]);
  const pages = data ? Math.ceil(data.total / PAGE) : 0;
  const pageNo = Math.floor(query.offset / PAGE) + 1;

  return (
    <>
      <LibBanner title="Books Catalogue" crumbs={[{ label: 'Find Materials' }, { label: 'Books Catalogue' }]}>
        <form className="lib-catsearch" role="search" onSubmit={submit}>
          <Icon name="search" size={20} />
          <label htmlFor="lib-cat-q" className="sr-only">Search the catalogue</label>
          <input id="lib-cat-q" type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Title, author, subject, ISBN or call number" autoComplete="off" />
          <button type="submit" className="btn btn--primary">Search</button>
        </form>
      </LibBanner>

      <section className="section lib-cat">
        <div className="container lib-cat__grid">
          <aside className={`lib-cat__filters${showFilters ? ' is-open' : ''}`} aria-label="Filter results">
            <div className="lib-cat__filters-head">
              <h2>Refine</h2>
              <button type="button" className="lib-icon-btn" onClick={() => setShowFilters(false)} aria-label="Close filters"><Icon name="close" size={18} /></button>
            </div>
            <label className="lib-switch">
              <input type="checkbox" checked={query.available === '1'} onChange={(e) => set('available', e.target.checked ? '1' : '')} />
              <span>Available now</span>
            </label>
            {FACETS.map(([name, label]) => (
              <Facet key={name} name={name} label={label} value={query[name]} options={data?.facets?.[name] || []} onChange={set} />
            ))}
            <button type="button" className="btn btn--primary btn--block lib-cat__done" onClick={() => setShowFilters(false)}>Show results</button>
          </aside>

          <div className="lib-cat__results">
            <div className="lib-cat__bar">
              <p aria-live="polite">
                {loading ? 'Searching…' : data ? (
                  <><strong>{data.total.toLocaleString()}</strong> {data.total === 1 ? 'title' : 'titles'}{q && <> for “{q}”</>}</>
                ) : null}
              </p>
              <div className="lib-cat__tools">
                <button type="button" className="btn btn--outline lib-cat__filter-btn" onClick={() => setShowFilters(true)}>
                  <Icon name="grid" size={15} /> Filters{active.length ? ` (${active.length})` : ''}
                </button>
                <label className="lib-select">
                  <span className="sr-only">Sort by</span>
                  <select value={query.sort || 'relevance'} onChange={(e) => set('sort', e.target.value === 'relevance' ? '' : e.target.value)}>
                    {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </label>
              </div>
            </div>

            {active.length > 0 && (
              <p className="lib-active">
                {active.map(([f, v]) => (
                  <button key={f} type="button" className="chip" onClick={() => set(f, '')}>
                    {v} <Icon name="close" size={12} /><span className="sr-only">Remove filter</span>
                  </button>
                ))}
              </p>
            )}

            {error ? (
              <Empty icon="alert" title="The catalogue could not be searched">
                <p>{error.message}</p>
              </Empty>
            ) : loading ? (
              <Skeletons count={4} className="lib-skel lib-skel--row" />
            ) : data.items.length ? (
              <>
                <ul className="lib-results">{data.items.map((b) => <ResultRow key={b.id} book={b} />)}</ul>
                {pages > 1 && (
                  <nav className="lib-pager" aria-label="Result pages">
                    <button type="button" className="btn btn--outline" disabled={pageNo === 1} onClick={() => set('offset', String(query.offset - PAGE))}>
                      <Icon name="arrowRight" size={15} className="lib-flip" /> Previous
                    </button>
                    <span>Page {pageNo} of {pages}</span>
                    <button type="button" className="btn btn--outline" disabled={pageNo === pages} onClick={() => set('offset', String(query.offset + PAGE))}>
                      Next <Icon name="arrowRight" size={15} />
                    </button>
                  </nav>
                )}
              </>
            ) : (
              <Empty title={q ? `Nothing matched “${q}”` : 'The catalogue is empty for now'}>
                <p>{settings.catalogueNote}</p>
                <p className="lib-empty__actions">
                  <Link to={to('/online-resources')} className="btn btn--outline">Try Online Resources</Link>
                  <Link to={to('/ask?type=suggest-purchase')} className="btn btn--primary">Suggest a purchase</Link>
                </p>
              </Empty>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

/** "John Hattie, L. S. Vygotsky" -> "Hattie, J., & Vygotsky, L. S." */
function apaAuthors(authors = '') {
  const list = authors.split(/\s*(?:,|;|&| and )\s*/).filter(Boolean).map((name) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    const last = parts.pop();
    return `${last}, ${parts.map((p) => p[0].toUpperCase() + '.').join(' ')}`;
  });
  if (list.length < 2) return list[0] || '';
  return `${list.slice(0, -1).join(', ')}, & ${list[list.length - 1]}`;
}

export function apaCitation(b) {
  const title = b.subtitle ? `${b.title}: ${b.subtitle[0].toUpperCase()}${b.subtitle.slice(1)}` : b.title;
  const author = apaAuthors(b.authors);
  return [
    author ? `${author.replace(/\.$/, '')}.` : '',
    `(${b.year || 'n.d.'}).`,
    `${title}${b.edition ? ` (${b.edition})` : ''}.`,
    b.publisher ? `${b.publisher}.` : '',
    b.url || '',
  ].filter(Boolean).join(' ');
}

function CopyButton({ text }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    } catch { /* clipboard blocked; the text stays selectable */ }
  };
  return (
    <button type="button" className="btn btn--outline lib-copy" onClick={copy}>
      <Icon name={done ? 'check' : 'file'} size={15} />{done ? 'Copied' : 'Copy citation'}
    </button>
  );
}

export function BookDetail() {
  const { id } = useParams();
  const { data: book, loading, error } = useAsync(() => libraryApi.book(id), [id]);
  useLibraryMeta(book?.title || 'Catalogue record');
  const [borrowing, setBorrowing] = useState(false);

  if (loading) return <section className="section"><div className="container"><Skeletons count={1} className="lib-skel lib-skel--detail" /></div></section>;
  if (error) {
    return (
      <section className="section">
        <div className="container">
          <Empty icon="book" title={error.status === 404 ? 'That title is not in the catalogue' : 'The record could not be loaded'}>
            <p>{error.message}</p>
            <p><Link to={to('/catalogue')} className="btn btn--primary">Back to the catalogue</Link></p>
          </Empty>
        </div>
      </section>
    );
  }

  const rows = [
    ['Author(s)', book.authors],
    ['Publisher', book.publisher],
    ['Year', book.year],
    ['Edition', book.edition],
    ['ISBN', book.isbn],
    ['Subject', book.subject && <Link to={to(`/catalogue?subject=${encodeURIComponent(book.subject)}`)}>{book.subject}</Link>],
    ['Format', book.format],
    ['Added', formatDate(book.added_on)],
  ].filter(([, v]) => v);
  const cite = apaCitation(book);

  return (
    <>
      <section className="lib-record">
        <div className="container">
          <nav className="lib-record__crumbs" aria-label="Breadcrumb">
            <Link to={to('/')}>Library</Link><Icon name="chevronRight" size={13} />
            <Link to={to('/catalogue')}>Catalogue</Link><Icon name="chevronRight" size={13} />
            <span aria-current="page">{book.title}</span>
          </nav>
          <div className="lib-record__grid">
            <BookCover book={book} size="lg" />
            <div className="lib-record__main">
              <span className="lib-book__format">{book.format}</span>
              <h1>{book.title}{book.subtitle && <span>{book.subtitle}</span>}</h1>
              {book.authors && <p className="lib-record__by">by {book.authors}</p>}
              {book.description && <p className="lib-record__desc">{book.description}</p>}
              <dl className="lib-record__meta">
                {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
              <div className="lib-cite">
                <h2>Cite this (APA 7)</h2>
                <p>{cite}</p>
                <CopyButton text={cite} />
              </div>
            </div>
            <aside className="lib-record__side">
              <h2>Where to find it</h2>
              <Availability book={book} />
              <dl>
                {book.call_number && <div><dt>Call number</dt><dd className="lib-callno lib-callno--lg">{book.call_number}</dd></div>}
                <div><dt>Collection</dt><dd>{book.collection}</dd></div>
                {book.location && <div><dt>Location</dt><dd>{book.location}</dd></div>}
                {book.copies > 0 && <div><dt>Copies</dt><dd>{book.available} of {book.copies} on the shelf</dd></div>}
              </dl>
              {book.url && (
                <a href={book.url} className="btn btn--primary btn--block" target="_blank" rel="noreferrer">
                  Read online <Icon name="external" size={15} />
                </a>
              )}
              {canBorrow(book) ? (
                <button type="button" className="btn btn--primary btn--block" onClick={() => setBorrowing(true)} aria-haspopup="dialog">
                  <Icon name="book" size={16} />Borrow this book
                </button>
              ) : book.copies > 0 && (
                <p className="lib-record__how">
                  {book.available > 0 ? 'This item is read in the library and cannot be borrowed.' : 'All copies are on loan. Check back soon.'}
                </p>
              )}
              <p className="lib-record__how">
                Request it online and collect it at the circulation desk with your College ID.
              </p>
            </aside>
          </div>
        </div>
      </section>
      {borrowing && <BorrowDialog book={book} onClose={() => setBorrowing(false)} />}
      {book.related?.length > 0 && (
        <section className="section section--alt">
          <div className="container">
            <h2 className="lib-h2">More on {book.subject}</h2>
            <ul className="lib-shelf-row">{book.related.map((b) => <li key={b.id}><BookCard book={b} /></li>)}</ul>
          </div>
        </section>
      )}
    </>
  );
}

export function NewArrivals() {
  useLibraryMeta('New Arrivals', 'The latest additions to the FOSCO Library collection.');
  const { data, loading } = useAsync(() => libraryApi.books({ sort: 'newest', limit: 48 }), []);
  return (
    <>
      <LibBanner title="New Arrivals" crumbs={[{ label: 'Find Materials' }, { label: 'New Arrivals' }]} />
      <section className="section">
        <div className="container">
          {loading ? <Skeletons count={8} className="lib-skel lib-skel--book" /> : data?.items.length ? (
            <ul className="lib-book-grid">{data.items.map((b) => <li key={b.id}><BookCard book={b} /></li>)}</ul>
          ) : (
            <Empty icon="bell" title="No new arrivals listed yet">
              <p>New titles appear here as the library adds them to the catalogue.</p>
            </Empty>
          )}
        </div>
      </section>
    </>
  );
}
