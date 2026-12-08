const crypto = require('crypto');
const nodemailer = require('nodemailer');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body || '{}'); } catch (e) { body = {}; } }
  body = body || {};
  const email = String(body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@gmail\.com$/.test(email)) return res.status(400).json({ error: 'Enter a Gmail address' });
  const secret = process.env.DAILY_SECRET, user = process.env.GMAIL_USER, pass = process.env.GMAIL_APP_PASSWORD;
  if (!secret || !user || !pass) return res.status(500).json({ error: 'Email sending is not set up yet' });
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const exp = Date.now() + 10 * 60 * 1000;
  const sig = crypto.createHmac('sha256', secret).update(email + '|' + code + '|' + exp).digest('hex');
  try {
    const tr = nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
    await tr.sendMail({
      from: 'New Rima <' + user + '>',
      to: email,
      subject: 'Your New Rima code: ' + code,
      text: 'Your New Rima Daily Update code is ' + code + '.\nIt works for 10 minutes. If you did not ask for it, ignore this email.'
    });
  } catch (e) {
    return res.status(502).json({ error: 'Could not send the email' });
  }
  return res.status(200).json({ exp, sig });
};
