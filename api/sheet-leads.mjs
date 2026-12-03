import { createHash, timingSafeEqual } from 'node:crypto';
import { leadStorage, requestIdPattern } from '../lib/kaiwa-storage.mjs';

const BATCH_SIZE = 100;
const columns = [
  'id', 'created_at', 'name', 'email', 'phone', 'residence', 'zalo_line', 'facebook_url',
  'koc_code', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'
];

function digest(value) {
  return createHash('sha256').update(value).digest();
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const secret = process.env.GOOGLE_SHEETS_SYNC_SECRET?.trim();
  if (!secret) return res.status(503).json({ code: 'SHEET_SYNC_NOT_CONFIGURED' });
  const provided = req.headers.authorization || '';
  if (!timingSafeEqual(digest(provided), digest(`Bearer ${secret}`))) {
    return res.status(401).json({ code: 'UNAUTHORIZED' });
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ code: 'METHOD_NOT_ALLOWED' });
  }

  const storage = leadStorage();
  if (!storage) return res.status(503).json({ code: 'LEAD_STORAGE_NOT_CONFIGURED' });

  const query = new URLSearchParams({ sheet_synced_at: 'is.null' });
  const options = { headers: storage.headers, signal: AbortSignal.timeout(8000) };
  if (req.method === 'GET') {
    query.set('select', columns.join(','));
    query.set('order', 'created_at.asc,id.asc');
    query.set('limit', String(BATCH_SIZE));
  } else {
    const ids = req.body?.ids;
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > BATCH_SIZE ||
        !ids.every(id => typeof id === 'string' && requestIdPattern.test(id))) {
      return res.status(400).json({ code: 'INVALID_IDS' });
    }
    query.set('id', `in.(${ids.join(',')})`);
    options.method = 'PATCH';
    options.body = JSON.stringify({ sheet_synced_at: new Date().toISOString() });
  }

  try {
    const response = await fetch(`${storage.endpoint}?${query}`, options);
    if (response.ok) {
      return res.status(200).json(req.method === 'GET' ? { leads: await response.json() } : { ok: true });
    }
    console.error('Kaiwa Sheets sync storage returned HTTP', response.status);
  } catch {
    console.error('Kaiwa Sheets sync storage request failed');
  }
  return res.status(502).json({ code: 'SHEET_SYNC_FAILED' });
}
