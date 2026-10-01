import { Link } from 'react-router-dom';
import { Icon } from './Icons.jsx';
import { Img } from './Img.jsx';

const isInternal = (href = '') => href.startsWith('/') && !href.startsWith('//') && !href.startsWith('/documents/');

function Heading({ block }) {
  const Tag = `h${Math.min(Math.max(block.level || 2, 2), 6)}`;
  return <Tag>{block.text}</Tag>;
}

/**
 * Rich text originates from our own archive extraction, where tags and attributes
 * were already whitelisted (see scripts/extract-content.mjs). It is trusted
 * first-party content, not user input.
 */
function RichText({ block, lead = false }) {
  return (
    <div
      className={lead ? 'rich-text rich-text--lead' : 'rich-text'}
      dangerouslySetInnerHTML={{ __html: block.html }}
    />
  );
}

function InfoBox({ block }) {
  const body = (
    <>
      {block.image && <img src={block.image} alt="" loading="lazy" />}
      {block.title && <h3>{block.title}</h3>}
      {block.description && <p>{block.description}</p>}
    </>
  );

  if (block.href && isInternal(block.href)) {
    return (
      <Link to={block.href} className="tile" style={{ color: 'inherit' }}>
        {body}
        <span className="content-card__action">Explore <Icon name="arrowRight" size={16} /></span>
      </Link>
    );
  }
  if (block.href) {
    return <a href={block.href} className="tile" target={/^https?:/.test(block.href) ? '_blank' : undefined} rel="noreferrer">{body}<span className="content-card__action">Open resource <Icon name="arrowRight" size={16} /></span></a>;
  }
  return <div className="tile">{body}</div>;
}

function Button({ block }) {
  if (!block.href) return null;
  return isInternal(block.href) ? (
    <Link to={block.href} className="btn btn--primary">
      {block.text}
      <Icon name="arrowRight" size={16} />
    </Link>
  ) : (
    <a className="btn btn--primary" href={block.href} target="_blank" rel="noreferrer">
      {block.text}
    </a>
  );
}

function Block({ block, lead = false }) {
  switch (block.type) {
    case 'heading':
      return <Heading block={block} />;
    case 'sectionHeading':
      return (
        <div className="section-head" style={{ marginBottom: 0 }}>
          {block.eyebrow && <span className="eyebrow">{block.eyebrow}</span>}
          <h2>{block.text}</h2>
        </div>
      );
    case 'richText':
      return <RichText block={block} lead={lead} />;
    case 'image':
      return <img src={block.src} alt={block.alt || ''} loading="lazy" />;
    case 'infoBox':
      return <InfoBox block={block} />;
    case 'button':
      return <Button block={block} />;
    case 'divider':
      return <hr style={{ border: 0, borderTop: '1px solid var(--border)' }} />;
    case 'accordion':
      return (
        <div className="content-accordion">
          {block.items.map((item, index) => (
            <details key={index} open={index === 0}>
              <summary>{item.title}<span aria-hidden="true">+</span></summary>
              <RichText block={item} />
            </details>
          ))}
        </div>
      );
    case 'people':
      return (
        <div className="content-people">
          {block.members.map((member, index) => (
            <article className="content-person" key={index}>
              {member.image ? <Img src={member.image} alt={member.name} loading="lazy" /> :
                <div className="content-person__placeholder" aria-hidden="true"><Icon name="user" size={40} /></div>}
              <div className="content-person__body">
                <h3>{member.name}</h3>
                {member.role && <p>{member.role}</p>}
              </div>
            </article>
          ))}
        </div>
      );
    default:
      return null;
  }
}

/**
 * Renders a page's extracted blocks. Consecutive info boxes are collected into a
 * grid so they read as a card row rather than a stack.
 */
export function Blocks({ blocks = [] }) {
  const out = [];
  // The opening paragraph gets a drop cap; find it once up front.
  const leadIndex = blocks.findIndex((b) => b.type === 'richText');

  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].type === 'infoBox') {
      const group = [];
      while (i < blocks.length && blocks[i].type === 'infoBox') group.push(blocks[i++]);
      i--;
      out.push(
        <div className={`grid grid--${group.length === 2 ? 2 : 3}`} key={`grp-${i}`}>
          {group.map((b, j) => (
            <Block block={b} key={j} />
          ))}
        </div>
      );
    } else {
      out.push(<Block block={blocks[i]} lead={i === leadIndex} key={i} />);
    }
  }
  return <div className="prose">{out}</div>;
}
