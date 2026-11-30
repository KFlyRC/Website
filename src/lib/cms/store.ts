import fs from 'node:fs/promises';
import path from 'node:path';

import { collectionOrder, getCollection, validateData } from '../../../cms/schema.mjs';

import {
  cmsStorage,
  githubApiUrl,
  githubBranch,
  githubRepo,
  githubToken,
  missingGithubConfig,
} from './config';

const BACKUP_DIR = path.join(process.cwd(), '.cms-backups');
const MAX_BACKUPS = 30;

export class CmsError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'CmsError';
    this.status = status;
  }
}

export class CmsValidationError extends CmsError {
  errors: string[];

  constructor(errors: string[]) {
    super(422, '内容校验未通过');
    this.name = 'CmsValidationError';
    this.errors = errors;
  }
}

export type CollectionRead = {
  data: unknown;
  sha?: string;
  savedAt?: string;
};

export type CollectionWrite = {
  data: unknown;
  sha?: string;
  savedAt: string;
};

type GithubFile = {
  raw: string;
  sha: string;
};

const requireCollection = (key: string) => {
  const collection = getCollection(key);
  if (!collection) throw new CmsError(404, `未知的内容分类：${key}`);
  return collection;
};

/* ---------- GitHub ---------- */

const githubHeaders = (): Record<string, string> => ({
  Authorization: `Bearer ${githubToken}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'sadf-team-site-cms',
});

const assertGithub = () => {
  const missing = missingGithubConfig();
  if (missing.length) {
    throw new CmsError(503, `后台未配置 ${missing.join(' / ')}，暂时无法读写内容`);
  }
};

const encodePath = (file: string) => file.split('/').map(encodeURIComponent).join('/');

const githubFileUrl = (file: string) =>
  `${githubApiUrl}/repos/${githubRepo}/contents/${encodePath(file)}`;

const decodeBase64 = (value: string) => {
  const binary = atob(value.replace(/\s/g, ''));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};

const encodeBase64 = (value: string) => {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
};

const githubReadFile = async (file: string): Promise<GithubFile | null> => {
  assertGithub();

  const response = await fetch(`${githubFileUrl(file)}?ref=${encodeURIComponent(githubBranch)}`, {
    headers: githubHeaders(),
    cache: 'no-store',
  });

  if (response.status === 404) return null;

  if (response.status === 401 || response.status === 403) {
    throw new CmsError(502, 'GitHub 拒绝读取：检查 GITHUB_TOKEN 是否有效且具有 Contents 读取权限');
  }

  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json();
      if (body?.message) detail = `：${body.message}`;
    } catch {
      // 忽略无法解析的错误响应
    }
    throw new CmsError(502, `GitHub 读取失败（${response.status}）${detail}`);
  }

  const body = await response.json();
  if (body?.encoding !== 'base64' || typeof body?.content !== 'string') {
    throw new CmsError(502, `无法读取 ${file}：文件过大或格式不受支持`);
  }

  return { raw: decodeBase64(body.content), sha: String(body.sha ?? '') };
};

const githubWriteFile = async (
  file: string,
  raw: string,
  sha: string | undefined,
  label: string,
): Promise<CollectionWrite> => {
  assertGithub();

  let currentSha = sha;
  if (!currentSha) {
    const existing = await githubReadFile(file);
    currentSha = existing?.sha;
  }

  const payload: Record<string, unknown> = {
    message: `cms: 更新${label}`,
    content: encodeBase64(raw),
    branch: githubBranch,
  };
  if (currentSha) payload.sha = currentSha;

  const response = await fetch(githubFileUrl(file), {
    method: 'PUT',
    headers: { ...githubHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (response.status === 409) {
    throw new CmsError(409, '内容已被其他人更新，请刷新页面后重新编辑');
  }

  if (response.status === 422) {
    const body = await response.json().catch(() => null);
    const message = String(body?.message ?? '');
    if (/protected/i.test(message)) {
      throw new CmsError(403, 'GitHub 分支受保护，无法提交；请调整分支保护规则或改用其他分支');
    }
    throw new CmsError(409, '内容已被其他人更新，请刷新页面后重新编辑');
  }

  if (response.status === 401 || response.status === 403) {
    throw new CmsError(502, 'GitHub 拒绝写入：检查 GITHUB_TOKEN 是否具有 Contents: Read and write 权限');
  }

  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json();
      if (body?.message) detail = `：${body.message}`;
    } catch {
      // 忽略无法解析的错误响应
    }
    throw new CmsError(502, `GitHub 提交失败（${response.status}）${detail}`);
  }

  const body = await response.json();
  const data = JSON.parse(raw);

  return {
    data,
    sha: body?.content?.sha ? String(body.content.sha) : undefined,
    savedAt: body?.commit?.committer?.date ?? new Date().toISOString(),
  };
};

/* ---------- 本地文件 ---------- */

const readLocalFile = async (file: string) => {
  const absolute = path.join(process.cwd(), file);
  const raw = await fs.readFile(absolute, 'utf8');
  const stat = await fs.stat(absolute);
  return { raw, savedAt: stat.mtime.toISOString() };
};

const pruneBackups = async (key: string) => {
  try {
    const files = (await fs.readdir(BACKUP_DIR))
      .filter((file) => file.startsWith(`${key}-`) && file.endsWith('.json'))
      .sort();
    const excess = files.length - MAX_BACKUPS;
    await Promise.all(
      files.slice(0, Math.max(0, excess)).map((file) => fs.unlink(path.join(BACKUP_DIR, file))),
    );
  } catch {
    // 备份清理失败不影响保存
  }
};

const backupLocalFile = async (key: string, raw: string) => {
  try {
    await fs.mkdir(BACKUP_DIR, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    await fs.writeFile(path.join(BACKUP_DIR, `${key}-${stamp}.json`), raw, 'utf8');
    await pruneBackups(key);
  } catch (error) {
    console.warn('[cms] 备份失败：', (error as Error).message);
  }
};

const writeLocalFile = async (key: string, file: string, raw: string): Promise<CollectionWrite> => {
  const absolute = path.join(process.cwd(), file);

  try {
    const previous = await fs.readFile(absolute, 'utf8');
    await backupLocalFile(key, previous);
  } catch {
    // 首次创建时没有旧版本
  }

  await fs.mkdir(path.dirname(absolute), { recursive: true });
  const temporary = `${absolute}.${process.pid}.tmp`;
  await fs.writeFile(temporary, raw, 'utf8');
  await fs.rename(temporary, absolute);

  return { data: JSON.parse(raw), savedAt: new Date().toISOString() };
};

/* ---------- 对外接口 ---------- */

export async function readCollection(key: string): Promise<CollectionRead> {
  const collection = requireCollection(key);

  if (cmsStorage === 'github') {
    const file = await githubReadFile(collection.file);
    if (!file) {
      throw new CmsError(404, `GitHub 仓库中找不到 ${collection.file}，请检查 GITHUB_REPO / GITHUB_BRANCH`);
    }
    return { data: JSON.parse(file.raw), sha: file.sha };
  }

  const file = await readLocalFile(collection.file);
  return { data: JSON.parse(file.raw), savedAt: file.savedAt };
}

export async function writeCollection(
  key: string,
  data: unknown,
  sha?: string,
): Promise<CollectionWrite> {
  const collection = requireCollection(key);

  const errors = validateData(key, data) as string[];
  if (errors.length) throw new CmsValidationError(errors);

  const finalData =
    collection.kind === 'array' && typeof collection.sortOnSave === 'function'
      ? collection.sortOnSave(data)
      : data;
  const raw = `${JSON.stringify(finalData, null, 2)}\n`;

  if (cmsStorage === 'github') {
    return githubWriteFile(collection.file, raw, sha, collection.label);
  }

  return writeLocalFile(key, collection.file, raw);
}

export async function listCollections() {
  return Promise.all(
    collectionOrder.map(async (key: string) => {
      const collection = getCollection(key);
      let count: number | null = null;

      try {
        const { data } = await readCollection(key);
        count = Array.isArray(data) ? data.length : null;
      } catch {
        count = null;
      }

      return {
        key,
        label: collection.label,
        en: collection.en,
        kind: collection.kind,
        count,
      };
    }),
  );
}
