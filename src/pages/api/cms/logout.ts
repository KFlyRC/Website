import type { APIRoute } from 'astro';

import { clearSession } from '../../../lib/cms/auth';
import { json } from '../../../lib/cms/http';

export const prerender = false;

export const POST: APIRoute = async ({ cookies }) => {
  clearSession(cookies);
  return json({ ok: true });
};

export const GET: APIRoute = async ({ cookies, redirect }) => {
  clearSession(cookies);
  return redirect('/cms/login', 303);
};
