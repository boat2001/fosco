import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
if (!process.argv[2]) throw new Error('Provide a new staging directory.');
const stage = path.resolve(process.argv[2]);
const output = path.join(root, 'client', 'dist');
const readJson = async (file) => JSON.parse(await readFile(path.join(root, file), 'utf8'));

for (const app of ['', 'howfar', 'adboard', 'lekcha']) {
  await readFile(path.join(output, app, 'index.html'));
}

const colport = await readJson('colport/backend/package.json');
const server = await readJson('server/package.json');
const source = await readJson('package.json');
const manifest = {
  name: source.name,
  version: source.version,
  private: true,
  type: 'module',
  engines: source.engines,
  workspaces: ['server', 'colport/backend'],
  scripts: {
    build: 'node --check server/src/index.js && npm run db:generate',
    start: 'node server/src/index.js',
    'db:generate': source.scripts['db:generate'],
    'db:migrate': source.scripts['db:migrate'],
    seed: source.scripts.seed,
  },
  dependencies: { prisma: colport.devDependencies.prisma },
};
delete colport.devDependencies;

await mkdir(stage);
const copy = async (file, options) => {
  const destination = path.join(stage, file);
  await mkdir(path.dirname(destination), { recursive: true });
  await cp(path.join(root, file), destination, { recursive: true, ...options });
};

await copy('client/dist', {
  filter: (file) => path.relative(output, file).split(path.sep)[0] !== 'uploads',
});

for (const file of [
  'server/src',
  'colport/backend/src',
  'colport/backend/prisma',
  'scripts/colport-db.mjs',
  'client/src/data/pages.json',
  'client/src/data/public-content.json',
  'client/src/library/seed.json',
  'package-lock.json',
]) {
  await copy(file);
}

for (const [file, contents] of [
  ['package.json', manifest],
  ['server/package.json', server],
  ['colport/backend/package.json', colport],
]) {
  await writeFile(path.join(stage, file), JSON.stringify(contents, null, 2) + '\n');
}
