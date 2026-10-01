import { db } from './db.js';

/** Update recovered pages without touching news, notices, users or enquiries. */
export function syncPages(pages) {
  const statement = db.prepare(`
    INSERT INTO pages (slug, path, title, description, hero_title, hero_image, blocks, updated_at)
    VALUES (@slug, @path, @title, @description, @hero_title, @hero_image, @blocks, datetime('now'))
    ON CONFLICT(slug) DO UPDATE SET
      path=excluded.path, title=excluded.title, description=excluded.description,
      hero_title=excluded.hero_title, hero_image=excluded.hero_image,
      blocks=excluded.blocks, updated_at=datetime('now')
  `);
  db.transaction(() => {
    for (const page of pages) statement.run({
      slug: page.slug, path: page.path, title: page.title,
      description: page.description || '', hero_title: page.hero?.title || page.title,
      hero_image: page.hero?.image || '', blocks: JSON.stringify(page.blocks),
    });
  })();
  return pages.length;
}
