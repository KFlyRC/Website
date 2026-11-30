import type { AstroCookies } from 'astro';

import { authEnabled, cmsPassword, sessionSecret } from './config';

const COOKIE_NAME = 'sadf_cms_session';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const encoder = new TextEncoder();

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

const constantTimeEqual = (a: string, b: string) => {
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  if (left.length !== right.length) return false;

  let diff = 0;
  for (let index = 0; index < left.length; index += 1) diff |= left[index] ^ right[index];
  return diff === 0;
};

const sign = async (payload: string) => {
  if (!sessionSecret) throw new Error('CMS 会话密钥未配置');

  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(sessionSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return toHex(new Uint8Array(signature));
};

export const authRequired = () => authEnabled;
export const authConfigured = () => Boolean(cmsPassword);

export const verifyPassword = (input: string) => {
  if (!cmsPassword) return false;
  return constantTimeEqual(input, cmsPassword);
};

export async function createSession(cookies: AstroCookies) {
  if (!sessionSecret) throw new Error('CMS 会话密钥未配置');

  const expires = Date.now() + MAX_AGE_SECONDS * 1000;
  const payload = String(expires);
  const value = `${payload}.${await sign(payload)}`;

  cookies.set(COOKIE_NAME, value, {
    path: '/',
    httpOnly: true,
    secure: Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: MAX_AGE_SECONDS,
  });
}

export function clearSession(cookies: AstroCookies) {
  cookies.delete(COOKIE_NAME, { path: '/' });
}

export async function isAuthenticated(cookies: AstroCookies) {
  if (!authEnabled) return true;
  if (!cmsPassword || !sessionSecret) return false;

  const raw = cookies.get(COOKIE_NAME)?.value;
  if (!raw) return false;

  const dot = raw.indexOf('.');
  if (dot < 1) return false;

  const payload = raw.slice(0, dot);
  const signature = raw.slice(dot + 1);
  const expires = Number(payload);
  if (!Number.isFinite(expires) || expires <= Date.now()) return false;

  return constantTimeEqual(signature, await sign(payload));
}

export const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
