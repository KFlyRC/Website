import type { APIContext } from 'astro';

import { isAuthenticated, authRequired } from './auth';
import { cmsPassword } from './config';
import { CmsError, CmsValidationError } from './store';

export const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });

export const sameOrigin = (request: Request) => {
  const origin = request.headers.get('origin');
  if (!origin) return true;

  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
};

export async function guard(context: APIContext, options: { csrf?: boolean } = {}) {
  if (options.csrf && !sameOrigin(context.request)) {
    return json({ error: '跨站请求已被拒绝' }, 403);
  }

  if (!authRequired()) return null;

  if (!cmsPassword) {
    return json({ error: '服务器未配置 CMS_PASSWORD，后台不可用' }, 503);
  }

  if (!(await isAuthenticated(context.cookies))) {
    return json({ error: '登录已过期，请重新登录' }, 401);
  }

  return null;
}

export async function readJsonBody(request: Request, limit = 2 * 1024 * 1024) {
  const raw = await request.text();
  if (raw.length > limit) throw new CmsError(413, '提交内容过大');
  if (!raw.trim()) throw new CmsError(400, '请求体为空');

  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    throw new CmsError(400, '请求体不是合法的 JSON');
  }
}

export const failure = (error: unknown) => {
  if (error instanceof CmsValidationError) {
    return json({ error: error.message, errors: error.errors }, error.status);
  }
  if (error instanceof CmsError) {
    return json({ error: error.message }, error.status);
  }

  console.error('[cms]', error);
  return json({ error: '服务器内部错误' }, 500);
};
