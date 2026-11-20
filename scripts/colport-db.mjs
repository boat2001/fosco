import dotenv from 'dotenv';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, 'server/.env') });
dotenv.config({ path: path.join(root, '.env') });
const require = createRequire(path.join(root, 'colport/backend/package.json'));
const action = process.argv[2];
const commands = {
  generate: [require.resolve('prisma/build/index.js'), 'generate'],
  migrate: [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'],
  seed: [path.join(root, 'colport/backend/src/scripts/seed.js')],
};
if (!commands[action]) throw new Error('Expected generate, migrate or seed');
if (action !== 'generate' && !(process.env.COLPORT_DATABASE_URL || process.env.DATABASE_URL)) throw new Error('Set DATABASE_URL or COLPORT_DATABASE_URL in server/.env');
const child = spawn(process.execPath, commands[action], {
  cwd: path.join(root, 'colport/backend'), stdio: 'inherit',
  env: { ...process.env, ...(process.env.COLPORT_DATABASE_URL ? { DATABASE_URL: process.env.COLPORT_DATABASE_URL } : {}) },
});
child.on('error', error => { console.error(error); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
