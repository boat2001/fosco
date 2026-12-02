import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Where uploads land in local development; live, they go to Vercel Blob instead.
export const UPLOAD_DIR = path.join(__dirname, '..', '..', 'client', 'public', 'uploads');

const client = path.join(__dirname, '..', '..', 'client');
const sourceMedia = path.join(client, 'public', 'media');
export const MEDIA_DIR = existsSync(sourceMedia) ? sourceMedia : path.join(client, 'dist', 'media');
