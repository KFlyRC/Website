import type { APIRoute } from 'astro';

import { failure, guard, json } from '../../../lib/cms/http';
import { listCollections } from '../../../lib/cms/store';

export const prerender = false;

export const GET: APIRoute = async (context) => {
  const denied = await guard(context);
  if (denied) return denied;

  try {
    return json({ ok: true, collections: await listCollections() });
  } catch (error) {
    return failure(error);
  }
};
