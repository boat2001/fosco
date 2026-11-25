/*
 * News & Posts pieces shared by the library home page and the News page: a
 * plain line for each post, and a dialog that shows the whole post in place.
 */
import { Dialog } from '../components/Dialog.jsx';
import { Icon } from '../components/Icons.jsx';
import { useAsync } from '../hooks.js';
import { libraryApi } from './api.js';
import { formatDate, Paragraphs } from './ui.jsx';

/** One post as a plain line: date, title and category, plus a short excerpt when `excerpt` is set. */
export function NewsRow({ post, onOpen, excerpt = false }) {
  const d = post.date ? new Date(post.date) : null;
  const valid = d && !Number.isNaN(d.getTime());
  return (
    <button type="button" className="lib-newsrow" onClick={() => onOpen(post)}>
      {valid && <time dateTime={post.date}>{d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</time>}
      <strong>{post.title}</strong>
      {post.category && <span className="lib-newsrow__cat">{post.category}{post.pinned && ' · Pinned'}</span>}
      {excerpt && post.excerpt && <span className="lib-newsrow__excerpt">{post.excerpt}</span>}
    </button>
  );
}

/** The full post in a dialog. Shows what the card already knows while the body loads. */
export function PostDialog({ post, onClose }) {
  const { data, loading, error } = useAsync(() => libraryApi.post(post.slug), [post.slug]);
  const full = { ...post, ...(data || {}) };
  return (
    <Dialog title={full.title} eyebrow={full.category || 'News'} onClose={onClose} wide>
      <div className="lib-postdlg">
        {full.date && (
          <p className="lib-postdlg__meta">
            <Icon name="calendar" size={15} />
            <time dateTime={full.date}>{formatDate(full.date)}</time>
          </p>
        )}
        {full.image && <img className="lib-postdlg__img" src={full.image} alt="" />}
        <div className="lib-prose">
          {error ? <p className="lib-muted">{error.message}</p>
            : loading && !full.body ? (
              <>
                {full.excerpt && <p>{full.excerpt}</p>}
                <span className="lib-skel lib-postdlg__skel" aria-label="Loading" />
              </>
            ) : <Paragraphs text={full.body || full.excerpt} />}
        </div>
      </div>
    </Dialog>
  );
}
