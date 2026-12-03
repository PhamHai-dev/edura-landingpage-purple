import { leadStorage } from '../lib/kaiwa-storage.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'HEAD') {
    res.setHeader('Allow', 'HEAD');
    return res.status(405).end();
  }

  const storage = leadStorage();
  if (!storage) return res.status(503).end();

  try {
    const response = await fetch(`${storage.endpoint}?select=japanese_level,zalo_phone&limit=0`, {
      headers: storage.headers,
      signal: AbortSignal.timeout(8000)
    });
    return res.status(response.ok ? 204 : 503).end();
  } catch {
    return res.status(503).end();
  }
}
