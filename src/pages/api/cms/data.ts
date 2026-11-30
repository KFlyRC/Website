import type { APIRoute } from 'astro';

import { getCollection } from '../../../../cms/schema.mjs';
import { failure, guard, json, readJsonBody } from '../../../lib/cms/http';
import { readCollection, writeCollection } from '../../../lib/cms/store';

export const prerender = false;

const collectionKey = (request: Request) =>
  new URL(request.url).searchParams.get('collection')?.trim() ?? '';

export const GET: APIRoute = async (context) => {
  const denied = await guard(context);
  if (denied) return denied;

  const key = collectionKey(context.request);
  if (!getCollection(key)) return json({ error: '未知的内容分类' }, 404);

  try {
    const result = await readCollection(key);
    return json({ ok: true, ...result });
  } catch (error) {
    return failure(error);
  }
};

export const POST: APIRoute = async (context) => {
  const denied = await guard(context, { csrf: true });
  if (denied) return denied;

  const key = collectionKey(context.request);
  if (!getCollection(key)) return json({ error: '未知的内容分类' }, 404);

  try {
    const body = await readJsonBody(context.request);
    if (!('data' in body)) return json({ error: '缺少 data 字段' }, 400);

    const sha = typeof body.sha === 'string' ? body.sha : undefined;
    const result = await writeCollection(key, body.data, sha);
    return json({ ok: true, ...result });
  } catch (error) {
    return failure(error);
  }
};
