// Free models, tried in this order. They are set here, not by the page: /api/chat is public
// and the gateway has other models too.
const CHAT_MODELS = ['openrouter/nvidia/nemotron-3.5-lightning:free', 'openrouter/openrouter/free'];
const TRY_MS = 25000;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // ── Proxy route ────────────────────────────────────────────────────────
    if (url.pathname === '/api/chat') {

      // Only POST allowed
      if (request.method === 'OPTIONS') {
        return cors(null, 204, request);
      }
      if (request.method !== 'POST') {
        return cors(new Response('Method Not Allowed', { status: 405 }), 405, request);
      }

      // Only allow requests from pesnik.dev itself
      const origin = request.headers.get('Origin') || '';
      const allowed = ['https://pesnik.dev', 'https://www.pesnik.dev'];
      if (!allowed.includes(origin)) {
        return new Response('Forbidden', { status: 403 });
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return cors(new Response('Bad Request', { status: 400 }), 400, request);
      }

      // Keep the system prompt and the latest turns, and refuse anything oversized
      const all = Array.isArray(body?.messages) ? body.messages : [];
      const messages = [...all.slice(0, 1), ...all.slice(1).slice(-12)];
      if (!messages.length || JSON.stringify(messages).length > 24000) {
        return cors(new Response('Bad Request', { status: 400 }), 400, request);
      }

      for (const model of CHAT_MODELS) {
        try {
          const content = await askGateway(env, model, messages);
          return cors(json({ choices: [{ message: { role: 'assistant', content } }] }, 200), 200, request);
        } catch (err) {
          // The reason goes to the Worker's log; visitors get a plain message
          console.error(`chat: ${model}: ${err.message}`);
        }
      }
      return cors(json({ error: { message: 'the AI is not available right now, please try again in a minute' } }, 503), 503, request);
    }

    // ── Everything else → static assets ───────────────────────────────────
    return env.ASSETS.fetch(request);
  },
};

// The gateway's address and key are Worker secrets, never in this public file.
async function askGateway(env, model, messages) {
  if (!env.GATEWAY_URL) throw new Error('GATEWAY_URL is not set');
  const headers = { 'Content-Type': 'application/json' };
  if (env.GATEWAY_API_KEY) headers['Authorization'] = `Bearer ${env.GATEWAY_API_KEY}`;

  const res = await fetch(env.GATEWAY_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ model, messages, max_tokens: 800, temperature: 0.3, stream: false }),
    signal: AbortSignal.timeout(TRY_MS),
  });
  if (!res.ok) throw new Error(`gateway answered ${res.status}`);

  const content = (await res.json())?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) throw new Error('gateway sent no text');
  return content;
}

function json(data, status) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

function cors(response, status, request) {
  const origin = request.headers.get('Origin') || '';
  const headers = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  };

  if (response === null) {
    return new Response(null, { status, headers });
  }

  const res = new Response(response.body, response);
  Object.entries(headers).forEach(([k, v]) => res.headers.set(k, v));
  return res;
}
