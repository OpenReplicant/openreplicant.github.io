import { defineConfig } from 'astro/config';
// pages of the site before this one, so that links to them still lead somewhere
const gone = ['about', 'product', 'services', 'saas', 'contribute', 'fund', 'onepage'];
export default defineConfig({
  site: 'https://openreplicant.com',
  output: 'static',
  redirects: Object.fromEntries(gone.map((p) => [`/${p}`, '/'])),
});
