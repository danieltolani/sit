// Public launch: only the home page is published.
// Runs before `astro build` on Vercel only (VERCEL=1), and moves every other page and API route
// out of src/pages inside the build machine, so they are never built or deployed. Your own copy is never touched
// (locally this does nothing).
import { readdirSync, mkdirSync, renameSync, existsSync } from 'node:fs';
import { join } from 'node:path';

if (process.env.VERCEL !== '1') {
  console.log('[home-only] local build: all pages kept');
  process.exit(0);
}
const pages = 'src/pages', parked = '.home-only-parked';
mkdirSync(parked, { recursive: true });
for (const name of readdirSync(pages)) {
  if (name === 'index.astro') continue;
  renameSync(join(pages, name), join(parked, name));
  console.log('[home-only] not published:', name);
}
if (!existsSync(join(pages, 'index.astro'))) throw new Error('[home-only] index.astro missing');
