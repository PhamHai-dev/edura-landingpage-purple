import { leadStorage, requestIdPattern } from '../lib/kaiwa-storage.mjs';

function json(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(body);
}

function field(value, maxLength) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length <= maxLength ? trimmed : '';
}

function isPhone(value) {
  return /^\+?[\d ().-]+$/.test(value) && /^\d{8,15}$/.test(value.replace(/\D/g, ''));
}

function facebookLink(value) {
  if (value == null || (typeof value === 'string' && !value.trim())) return null;
  const link = field(value, 2048);
  if (!link) return undefined;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(link) ? link : `https://${link}`);
    const domain = url.hostname.toLowerCase();
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password &&
        (domain === 'facebook.com' || domain.endsWith('.facebook.com') ||
          ['fb.com', 'fb.me', 'fb.watch'].includes(domain))) {
      url.protocol = 'https:';
      return url.href;
    }
  } catch {
    // The form accepts full Facebook links.
  }
  return undefined;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { code: 'METHOD_NOT_ALLOWED' });
  }
  if (!/^application\/json\s*(?:;|$)/i.test(req.headers['content-type'] || '')) {
    return json(res, 415, { code: 'JSON_REQUIRED' });
  }

  const body = req.body ?? {};
  const id = field(body.requestId, 36);
  const name = field(body.name, 120);
  const email = field(body.email, 254);
  const phone = field(body.phone, 32);
  const residence = field(body.residence, 2);
  const zaloPhone = field(body.zaloPhone ?? body.zaloLine, 32);
  const facebookUrl = facebookLink(body.facebookUrl);
  const code = field(body.kocCode, 64).toUpperCase();
  const kocCode = /^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(code) ? code : null;

  if (!requestIdPattern.test(id) || !name ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !isPhone(phone) || !['VN', 'JP'].includes(residence) || !isPhone(zaloPhone)) {
    return json(res, 400, { code: 'INVALID_LEAD' });
  }
  if (facebookUrl === undefined) return json(res, 400, { code: 'INVALID_FACEBOOK_URL' });

  const storage = leadStorage();
  if (!storage) return json(res, 503, { code: 'LEAD_STORAGE_NOT_CONFIGURED' });

  const lead = { id, name, email, phone, residence, zalo_line: zaloPhone };
  if (facebookUrl) lead.facebook_url = facebookUrl;
  if (kocCode) lead.koc_code = kocCode;
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
    const value = field(body[key], 128);
    if (value && !/[\u0000-\u001f\u007f]/.test(value)) lead[key] = value;
  }

  try {
    const response = await fetch(`${storage.endpoint}?on_conflict=id`, {
      method: 'POST',
      headers: { ...storage.headers, Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify(lead),
      signal: AbortSignal.timeout(8000)
    });
    if (response.ok) return json(res, 201, { ok: true });
    console.error('Kaiwa lead storage returned HTTP', response.status);
  } catch {
    console.error('Kaiwa lead storage request failed');
  }
  return json(res, 502, { code: 'LEAD_STORAGE_FAILED' });
}
