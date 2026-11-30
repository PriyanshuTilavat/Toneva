import { createServer } from 'node:http';

const PORT = Number(process.env.PORT || 3000);
const ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:8000';
const REPLICATE = 'https://api.replicate.com/v1';
const MAX_BODY = 32 * 1024 * 1024;
const fail = (res, status, message) => reply(res, status, { error: message });
function reply(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store',
    'access-control-allow-origin': ORIGIN, 'vary': 'Origin' });
  res.end(JSON.stringify(payload));
}
async function jsonBody(req) {
  let body = '', length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > MAX_BODY) { const error = new Error('Upload is too large'); error.status = 413; throw error; }
    body += chunk.toString('utf8');
  }
  try { return JSON.parse(body); } catch { const error = new Error('Invalid JSON'); error.status = 400; throw error; }
}
function validImage(value) {
  return typeof value === 'string' && /^data:image\/(png|jpeg|webp);base64,[a-z\d+/=]+$/i.test(value) && value.length <= 15 * 1024 * 1024;
}
function outputUrl(output) {
  if (typeof output === 'string' && output.startsWith('https://')) return output;
  if (Array.isArray(output)) return output.find(x => typeof x === 'string' && x.startsWith('https://')) || null;
  return null;
}
async function replicate(path, options = {}) {
  const response = await fetch(REPLICATE + path, {
    ...options, headers: { 'Authorization': 'Bearer ' + process.env.REPLICATE_API_TOKEN,
      'Content-Type': 'application/json', 'Prefer': 'wait=10', ...(options.headers || {}) },
    signal: AbortSignal.timeout(30000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.detail || data?.error || 'AI provider request failed');
  return data;
}
const clients = new Map();
function limited(req) {
  const ip = req.socket.remoteAddress || 'unknown', now = Date.now();
  const previous = (clients.get(ip) || []).filter(t => now - t < 60000);
  if (previous.length >= 8) return true;
  previous.push(now); clients.set(ip, previous);
  if (clients.size > 3000) clients.clear();
  return false;
}
createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'access-control-allow-origin': ORIGIN,
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'Content-Type', 'vary': 'Origin' });
    return res.end();
  }
  if (req.url === '/api/health' && req.method === 'GET') {
    return reply(res, 200, { ok: true, tryonConfigured: Boolean(process.env.REPLICATE_API_TOKEN && process.env.REPLICATE_TRYON_VERSION) });
  }
  if (!['/api/tryon', '/api/tryon/status'].includes(req.url) || req.method !== 'POST') return fail(res, 404, 'Not found');
  if (req.headers.origin !== ORIGIN) return fail(res, 403, 'Origin is not allowed');
  if (limited(req)) return fail(res, 429, 'Too many requests; try again later');
  if (!process.env.REPLICATE_API_TOKEN || !process.env.REPLICATE_TRYON_VERSION) return fail(res, 503, 'AI try-on has not been configured on the server');
  try {
    const body = await jsonBody(req);
    if (req.url === '/api/tryon') {
      if (!validImage(body.person) || !validImage(body.garment)) return fail(res, 400, 'Please upload JPG, PNG or WEBP images, each under 10 MB');
      const prediction = await replicate('/predictions', { method: 'POST', body: JSON.stringify({
        version: process.env.REPLICATE_TRYON_VERSION,
        input: { human_img: body.person, garm_img: body.garment, garment_des: body.description || 'Clothing item' }
      }) });
      return reply(res, 200, { id: prediction.id, status: prediction.status, image: outputUrl(prediction.output) });
    }
    if (!/^[a-zA-Z0-9_-]{8,100}$/.test(body.id || '')) return fail(res, 400, 'Invalid prediction ID');
    const prediction = await replicate('/predictions/' + encodeURIComponent(body.id));
    return reply(res, 200, { id: prediction.id, status: prediction.status, image: outputUrl(prediction.output),
      error: prediction.status === 'failed' ? 'AI processing failed' : undefined });
  } catch (error) {
    console.error('AI request failed:', error.message);
    return fail(res, error.status || 502, error.status ? error.message : 'Unable to complete AI request');
  }
}).listen(PORT, () => console.log('Toneva AI API listening on port ' + PORT));
