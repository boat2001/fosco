import { build } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const [dir, name] of [['client', ''], ['colport/howfar', 'howfar'], ['colport/adboard', 'adboard'], ['colport/lekcha', 'lekcha']]) {
  await build({
    root: path.join(root, dir),
    configFile: path.join(root, dir, 'vite.config.js'),
    build: { outDir: path.join(root, 'client/dist', name), emptyOutDir: true },
    // One deployment always uses its own backend, regardless of old local env files.
    define: name ? { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api/colport/api'), 'import.meta.env.VITE_COLLEGE_NAME': JSON.stringify('Foso College of Education'), 'import.meta.env.VITE_COLLEGE_LOGO': JSON.stringify('/' + name + '/fosco.png') } : {
      'import.meta.env.VITE_COLPORT_API_URL': JSON.stringify('/api/colport/api'),
      'import.meta.env.VITE_HOWFAR_URL': JSON.stringify('/howfar'),
      'import.meta.env.VITE_ADBOARD_URL': JSON.stringify('/adboard'),
      'import.meta.env.VITE_LEKCHA_URL': JSON.stringify('/lekcha'),
    },
  });
}
