import { existsSync, readdirSync } from 'node:fs';

import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

// 本地 CMS 备份只用于开发，不进入 Vercel Function 的打包结果。
const backupDir = new URL('./.cms-backups/', import.meta.url);
const backupFiles = existsSync(backupDir)
  ? readdirSync(backupDir)
      .filter((file) => file.endsWith('.json'))
      .map((file) => new URL(file, backupDir))
  : [];

// https://astro.build/config
export default defineConfig({
  site: 'https://sadf.example.com',
  integrations: [sitemap({ filter: (page) => !page.includes('/cms') })],
  adapter: vercel({ excludeFiles: backupFiles }),
  vite: {
    plugins: [tailwindcss()],
  },
});
