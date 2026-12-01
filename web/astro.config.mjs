// @ts-check
import { defineConfig } from 'astro/config';

import node from '@astrojs/node';
import vercel from '@astrojs/vercel';

// https://astro.build/config
// On Vercel (VERCEL=1 during its builds) use the Vercel adapter; locally keep the Node server.
export default defineConfig({
  adapter: process.env.VERCEL ? vercel() : node({
    mode: 'standalone'
  })
});
