const crypto = require('crypto');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b || '{}'); } catch (e) { b = {}; } }
  b = b || {};
  const secret = process.env.DAILY_SECRET;
  if (!secret) return res.status(500).json({ error: 'Not set up yet' });
  const email = String(b.email || '').trim().toLowerCase();
  const code = String(b.code || '').trim();
  const exp = Number(b.exp);
  const sig = String(b.sig || '');
  if (!/^\d{6}$/.test(code) || !exp || exp < Date.now()) return res.status(400).json({ error: 'Code expired, ask for a new one' });
  const want = crypto.createHmac('sha256', secret).update(email + '|' + code + '|' + exp).digest('hex');
  let ok = false;
  try { ok = sig.length === want.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want)); } catch (e) {}
  if (!ok) { await new Promise(r => setTimeout(r, 800)); return res.status(400).json({ error: 'Wrong code' }); }
  return res.status(200).json({ ok: true });
};
