const requestIdPattern = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;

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
  const zaloLine = field(body.zaloLine, 32);

  if (!requestIdPattern.test(id) || !name ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !isPhone(phone) || !['VN', 'JP'].includes(residence) || !isPhone(zaloLine)) {
    return json(res, 400, { code: 'INVALID_LEAD' });
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceKey) {
    return json(res, 503, { code: 'LEAD_STORAGE_NOT_CONFIGURED' });
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/kaiwa_leads?on_conflict=id`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        ...(serviceKey.startsWith('sb_secret_') ? {} : { Authorization: `Bearer ${serviceKey}` }),
        'Content-Type': 'application/json',
        Prefer: 'resolution=ignore-duplicates,return=minimal'
      },
      body: JSON.stringify({ id, name, email, phone, residence, zalo_line: zaloLine }),
      signal: AbortSignal.timeout(8000)
    });

    if (response.ok) return json(res, 201, { ok: true });
    console.error('Kaiwa lead storage returned HTTP', response.status);
  } catch {
    console.error('Kaiwa lead storage request failed');
  }
  return json(res, 502, { code: 'LEAD_STORAGE_FAILED' });
}
