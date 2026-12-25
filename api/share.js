/* ==========================================================================
   ViewHTML â€” Vercel Serverless Short Link API (/api/share)
   Supports Upstash Redis / Vercel KV (zero extra npm packages needed!)
   Env vars auto-detected:
     - UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
     - OR KV_REST_API_URL + KV_REST_API_TOKEN
   Turns huge HTML files into ultra-short links: https://your-site/?s=aB3x9K1
   ========================================================================== */

const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const MAX_PAYLOAD_BYTES = 2 * 1024 * 1024; // 2 MB max per shared file
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

function generateId(len = 7) {
  let id = '';
  const bytes = new Uint8Array(len);
  if (globalThis.crypto && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < len; i++) id += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  } else {
    for (let i = 0; i < len; i++) id += ID_ALPHABET[Math.floor(Math.random() * ID_ALPHABET.length)];
  }
  return id;
}

function getRedisConfig() {
  // 1. Standard Vercel KV / Upstash env vars
  const directPairs = [
    ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
    ['KV_REST_API_URL', 'KV_REST_API_TOKEN']
  ];
  for (const [uKey, tKey] of directPairs) {
    if (process.env[uKey] && process.env[tKey]) {
      return { url: process.env[uKey].replace(/\/+$/, ''), token: process.env[tKey] };
    }
  }

  // 2. Auto-detect custom-prefixed Vercel Storage env vars (e.g. MYAPP_KV_REST_API_URL)
  const keys = Object.keys(process.env || {});
  for (const k of keys) {
    if (/_(KV_REST_API_URL|UPSTASH_REDIS_REST_URL)$/.test(k) && process.env[k]) {
      const tokenKey = k.replace(/_URL$/, '_TOKEN');
      if (process.env[tokenKey]) {
        return { url: process.env[k].replace(/\/+$/, ''), token: process.env[tokenKey] };
      }
    }
  }
  return null;
}

async function redisCommand(cfg, commandArray) {
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(commandArray)
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Redis error ${res.status}: ${text}`);
  }
  return res.json();
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const cfg = getRedisConfig();

  // Safe health check endpoint (never exposes secrets)
  if (req.method === 'GET' && req.query && req.query.health) {
    return res.status(200).json({ ok: true, configured: Boolean(cfg), mode: cfg ? 'upstash-rest' : 'none' });
  }

  if (!cfg) {
    return res.status(503).json({
      error: 'storage_not_configured',
      message: 'Connect Upstash Redis / Vercel KV in Vercel Dashboard -> Storage to enable ultra-short links.'
    });
  }

  // GET /api/share?id=XXXX -> retrieve shared HTML
  if (req.method === 'GET') {
    const id = String((req.query && req.query.id) || '').trim();
    if (!/^[A-Za-z0-9_-]{4,16}$/.test(id)) {
      return res.status(400).json({ error: 'invalid_id' });
    }
    try {
      const data = await redisCommand(cfg, ['GET', `vh:${id}`]);
      if (!data || !data.result) {
        return res.status(404).json({ error: 'not_found' });
      }
      const parsed = JSON.parse(data.result);
      return res.status(200).json(parsed);
    } catch (err) {
      return res.status(500).json({ error: 'read_failed', message: err.message });
    }
  }

  // POST /api/share -> save HTML and return short ID
  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const name = String(body.n || body.name || 'shared.html').slice(0, 120);
      const html = String(body.h || body.html || '');

      if (!html) {
        return res.status(400).json({ error: 'empty_html' });
      }
      const byteLen = Buffer.byteLength(html, 'utf8');
      if (byteLen > MAX_PAYLOAD_BYTES) {
        return res.status(413).json({ error: 'too_large', maxBytes: MAX_PAYLOAD_BYTES });
      }

      const id = generateId(7);
      const payload = JSON.stringify({ n: name, h: html, ts: Date.now() });
      await redisCommand(cfg, ['SET', `vh:${id}`, payload, 'EX', String(DEFAULT_TTL_SECONDS)]);

      return res.status(201).json({
        id,
        bytes: byteLen,
        expiresInDays: 30
      });
    } catch (err) {
      return res.status(500).json({ error: 'write_failed', message: err.message });
    }
  }

  return res.status(405).json({ error: 'method_not_allowed' });
};
