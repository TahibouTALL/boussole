// Fonction serverless Vercel : relaie les messages de l'assistant Boussole vers Claude.
// Variables d'environnement (à définir dans Vercel) :
//   ANTHROPIC_API_KEY  — clé API Anthropic (obligatoire pour activer l'IA)
//   APP_PASSWORD       — mot de passe demandé par la page avant d'utiliser l'IA (recommandé, sinon le site est public)
const Anthropic = require('@anthropic-ai/sdk');

const MODEL = 'claude-opus-5-5';
const MAX_TURNS = 12;
const MAX_CHARS = 60000;

function cleanMessages(input) {
  if (!Array.isArray(input)) return [];
  const out = [];
  for (const m of input.slice(-MAX_TURNS)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string' || !m.content.trim()) continue;
    out.push({ role: m.role, content: m.content.slice(0, MAX_CHARS) });
  }
  // La conversation doit commencer et finir par un tour utilisateur.
  while (out.length && out[0].role !== 'user') out.shift();
  while (out.length && out[out.length - 1].role !== 'user') out.pop();
  return out;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const configured = !!process.env.ANTHROPIC_API_KEY;
  const needsPassword = !!process.env.APP_PASSWORD;

  if (req.method === 'GET') return res.status(200).json({ ok: true, configured, needsPassword });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });

  // N'accepte que les appels venant de la page elle-même.
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  let originHost = '';
  try { originHost = new URL(req.headers.origin || req.headers.referer || '').host; } catch (e) { originHost = ''; }
  if (originHost && host && originHost !== host) return res.status(403).json({ error: 'forbidden' });

  if (needsPassword && req.headers['x-app-key'] !== process.env.APP_PASSWORD) return res.status(401).json({ error: 'unauthorized' });
  if (!configured) return res.status(503).json({ error: 'not_configured' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const messages = cleanMessages(body && body.messages);
  if (!messages.length) return res.status(400).json({ error: 'empty' });
  if (messages.reduce((n, m) => n + m.content.length, 0) > MAX_CHARS) return res.status(413).json({ error: 'too_large' });

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 2000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      messages,
    });
    if (response.stop_reason === 'refusal') return res.status(200).json({ refused: true, text: '' });
    const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
    return res.status(200).json({ text, truncated: response.stop_reason === 'max_tokens' });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return res.status(503).json({ error: 'bad_key' });
    if (error instanceof Anthropic.RateLimitError) return res.status(429).json({ error: 'rate_limited' });
    if (error instanceof Anthropic.APIError) return res.status(502).json({ error: 'upstream', status: error.status });
    console.error(error);
    return res.status(500).json({ error: 'server_error' });
  }
};
