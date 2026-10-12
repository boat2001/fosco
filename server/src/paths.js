import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Where uploads land in local development; live, they go to Vercel Blob instead.
export const UPLOAD_DIR = path.join(__dirname, '..', '..', 'client', 'public', 'uploads');
