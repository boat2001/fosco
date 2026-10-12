import { query, transaction, NOW } from './db.js';

/** Update recovered pages without touching news, notices, users or enquiries. */
export async function syncPages(pages) {
  await transaction(async (client) => {
    for (const page of pages) {
      await query(`
        INSERT INTO pages (slug, path, title, description, hero_title, hero_image, blocks, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ${NOW})
        ON CONFLICT(slug) DO UPDATE SET
          path=excluded.path, title=excluded.title, description=excluded.description,
          hero_title=excluded.hero_title, hero_image=excluded.hero_image,
          blocks=excluded.blocks, updated_at=${NOW}
      `, [
        page.slug, page.path, page.title, page.description || '',
        page.hero?.title || page.title, page.hero?.image || '', JSON.stringify(page.blocks),
      ], client);
    }
  });
  return pages.length;
}
