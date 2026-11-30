#!/usr/bin/env node
// `pnpm cms`：启动 Astro 开发服务器，并打开可视化内容编辑器。
// 编辑器只在开发模式可用，不会进入生产构建。

import { spawn } from 'node:child_process';
import process from 'node:process';

const PORT = 4321;
const CMS_URL = `http://localhost:${PORT}/cms`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const astroBin = new URL('../node_modules/astro/bin/astro.mjs', import.meta.url).pathname;

const child = spawn(process.execPath, [astroBin, 'dev'], {
  stdio: 'inherit',
  env: { ...process.env, FORCE_COLOR: '1' },
});

let closed = false;
const shutdown = (code = 0) => {
  if (closed) return;
  closed = true;
  if (!child.killed) child.kill('SIGINT');
  setTimeout(() => process.exit(code), 150);
};

child.on('exit', (code) => shutdown(code ?? 0));
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

const openBrowser = (url) => {
  const platform = process.platform;
  const command = platform === 'darwin' ? 'open' : platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = platform === 'win32' ? ['/c', 'start', '', url] : [url];
  const opener = spawn(command, args, { stdio: 'ignore' });
  opener.on('error', () => {
    console.log(`\n编辑器地址：${url}\n`);
  });
};

(async () => {
  const deadline = Date.now() + 25000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${CMS_URL}/`, { redirect: 'manual' });
      if (response.status < 500) {
        console.log(`\n  SADF 内容编辑器： ${CMS_URL}\n`);
        openBrowser(CMS_URL);
        return;
      }
    } catch {
      // 服务器还没起来
    }
    await sleep(350);
  }
  console.log(`\n未能自动确认服务器状态，请手动打开：${CMS_URL}\n`);
})();
