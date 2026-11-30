import type { APIRoute } from 'astro';

import { authRequired, createSession, delay, verifyPassword } from '../../../lib/cms/auth';
import { cmsPassword } from '../../../lib/cms/config';
import { json, sameOrigin } from '../../../lib/cms/http';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!sameOrigin(request)) return json({ error: '跨站请求已被拒绝' }, 403);

  if (!authRequired()) return json({ ok: true, skipped: true });

  if (!cmsPassword) {
    return json({ error: '服务器未配置 CMS_PASSWORD，后台不可用' }, 503);
  }

  let password = '';
  try {
    const body = await request.json();
    if (typeof body?.password === 'string') password = body.password;
  } catch {
    return json({ error: '请求格式不正确' }, 400);
  }

  if (!verifyPassword(password)) {
    // 简单的减速剂，降低暴力尝试速度
    await delay(400);
    return json({ error: '密码不正确' }, 401);
  }

  await createSession(cookies);
  return json({ ok: true });
};

export const GET: APIRoute = () => json({ error: '请使用 POST 登录' }, 405);
