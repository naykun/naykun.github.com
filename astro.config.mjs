import { defineConfig } from 'astro/config';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// Match Abacus locally, without sending preview traffic to the public counter.
const previewCounter = {
  name: 'preview-counter',
  configureServer(server) {
    const file = new URL('./.astro/visitors.txt', import.meta.url);
    server.middlewares.use('/__visitors', (req, res, next) => {
      if (req.url !== '/get' && req.url !== '/hit') return next();
      let value = existsSync(file) ? Number(readFileSync(file, 'utf8')) : 0;
      if (req.url === '/hit') writeFileSync(file, String(++value));
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({value}));
    });
  },
};

export default defineConfig({
  devToolbar: { enabled: false },
  site: 'https://naykun.github.io',
  output: 'static',
  build: { format: 'file' },
  vite: { plugins: [previewCounter] },
});
