import { existsSync, readdirSync } from 'node:fs';

import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import react from '@astrojs/react';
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

// Vercel 上使用 Vercel Adapter；本地构建使用 Node Adapter，避免 Windows 无符号链接权限时构建失败。
const adapter = process.env.VERCEL
  ? vercel({ excludeFiles: backupFiles })
  : node({ mode: 'standalone' });

// https://astro.build/config
export default defineConfig({
  site: 'https://sadf.example.com',
  integrations: [react(), sitemap({ filter: (page) => !page.includes('/cms') })],
  adapter,
  vite: {
    plugins: [tailwindcss()],
  },
});
