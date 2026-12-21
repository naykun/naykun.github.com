import { defineConfig } from 'astro/config';
export default defineConfig({ devToolbar: { enabled: false }, site: 'https://naykun.github.io', output: 'static', build: { format: 'file' } });
