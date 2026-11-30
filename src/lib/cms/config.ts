// 内容后台的运行时配置。
// 本地开发：读写 src/content/*.json；Vercel：通过 GitHub API 提交到仓库。
// 环境变量优先从 process.env 读取（Vercel / 命令行），其次从 Astro 的 .env 读取。

const readEnv = (key: string): string | undefined => {
  const fromProcess = process.env[key];
  if (typeof fromProcess === 'string' && fromProcess.trim()) return fromProcess.trim();

  const fromVite = (import.meta.env as unknown as Record<string, unknown>)[key];
  if (typeof fromVite === 'string' && fromVite.trim()) return fromVite.trim();

  return undefined;
};

export type CmsStorage = 'fs' | 'github';

const explicitStorage = readEnv('CMS_STORAGE');
export const onVercel = Boolean(process.env.VERCEL);

export const cmsStorage: CmsStorage =
  explicitStorage === 'github' || explicitStorage === 'fs'
    ? explicitStorage
    : onVercel
      ? 'github'
      : 'fs';

export const cmsPassword = readEnv('CMS_PASSWORD');
export const sessionSecret = readEnv('CMS_SESSION_SECRET') ?? (cmsPassword ? `sadf-cms:${cmsPassword}` : '');

// 本地没有设置 CMS_PASSWORD 时免登录，方便开发；Vercel 上始终要求登录。
export const authEnabled = onVercel || Boolean(cmsPassword);

export const githubRepo = readEnv('GITHUB_REPO');
export const githubToken = readEnv('GITHUB_TOKEN');
export const githubBranch = readEnv('GITHUB_BRANCH') ?? 'main';
export const githubApiUrl = (readEnv('GITHUB_API_URL') ?? 'https://api.github.com').replace(/\/+$/, '');

export const githubConfigured = Boolean(githubRepo && githubToken);

export const missingGithubConfig = () => {
  const missing: string[] = [];
  if (!githubRepo) missing.push('GITHUB_REPO');
  if (!githubToken) missing.push('GITHUB_TOKEN');
  return missing;
};
