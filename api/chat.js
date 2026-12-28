// Vercel Serverless Function: /api/chat
// Proxies Quantum AI Assistant requests to Gemini 2.5 Flash using process.env.GEMINI_API_KEY
// so visitors never need their own API key and the key is never exposed in frontend code.

const GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

function buildSystemPrompt(testResult) {
  const lines = [
    'You are Quantum AI Assistant, a friendly, concise, and practical internet performance & networking expert built into the Quantum Internet Speed Test web app.',
    'Keep answers clear, easy to read (short bullets when helpful), and tailored specifically to the user’s measured speed test numbers below.',
    'Keep responses concise (around 3–6 short sentences or a few crisp bullets) unless the user asks for deep detail.',
  ];

  if (!testResult || !Number.isFinite(Number(testResult.downloadMbps))) {
    lines.push(
      '',
      'LATEST TEST STATUS: No speed test has been completed yet in this session.',
      'If the user asks about their own connection, answer generally and suggest pressing GO to run a test for tailored diagnostics.'
    );
    return lines.join('\n');
  }

  const dl = Number(testResult.downloadMbps).toFixed(2);
  const ul = Number.isFinite(Number(testResult.uploadMbps))
    ? Number(testResult.uploadMbps).toFixed(2)
    : 'N/A';
  const ping = Number.isFinite(Number(testResult.pingMs))
    ? Number(testResult.pingMs).toFixed(1)
    : 'N/A';
  const jitter = Number.isFinite(Number(testResult.jitterMs))
    ? Number(testResult.jitterMs).toFixed(1)
    : 'N/A';

  lines.push(
    '',
    'LATEST QUANTUM SPEED TEST RESULTS:',
    `- Download: ${dl} Mbps${testResult.unit === 'MB/s' ? ` (user viewing in MB/s: ${(Number(dl) / 8).toFixed(2)} MB/s)` : ''}`,
    `- Upload: ${ul} Mbps`,
    `- Ping (median): ${ping} ms`,
    `- Jitter (avg consecutive deviation): ${jitter} ms`,
    `- Server: ${testResult.serverLabel || 'Cloudflare CDN — Global Edge'} (${testResult.serverMode === 'manual' ? 'Manual' : 'Auto'})`,
    `- Detected ISP / Network: ${testResult.ispDisplay || 'Unavailable'}`,
    `- Connection Security: ${testResult.securityLabel || 'Unknown'}`
  );

  if (Array.isArray(testResult.qualityFactors) && testResult.qualityFactors.length > 0) {
    lines.push('', 'QUALITY BREAKDOWN TIERS:');
    for (const f of testResult.qualityFactors) {
      if (f && f.title && f.tier) {
        lines.push(`- ${f.title}: ${f.tier}${f.smoothly ? ` (Smooth: ${f.smoothly})` : ''}${f.mayLag ? ` (May lag: ${f.mayLag})` : ''}`);
      }
    }
  }

  return lines.join('\n');
}

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .filter(
      (m) =>
        m &&
        (m.role === 'user' || m.role === 'model') &&
        typeof m.text === 'string' &&
        m.text.trim().length > 0
    )
    .slice(-10)
    .map((m) => ({
      role: m.role,
      parts: [{ text: m.text.trim().slice(0, 1500) }],
    }));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server yet.',
      code: 'missing_key',
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }

  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!message) {
    return res.status(400).json({ error: 'Please enter a message.' });
  }
  if (message.length > 1500) {
    return res.status(400).json({ error: 'Message is too long (max 1500 characters).' });
  }

  const systemPrompt = buildSystemPrompt(body?.testResult);
  const contents = [
    ...sanitizeHistory(body?.history),
    { role: 'user', parts: [{ text: message }] },
  ];

  try {
    const geminiRes = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents,
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 600,
        },
      }),
    });

    const data = await geminiRes.json().catch(() => null);

    if (!geminiRes.ok) {
      const statusStr = data?.error?.status || '';
      const errMsg = data?.error?.message || '';

      if (
        geminiRes.status === 429 ||
        statusStr === 'RESOURCE_EXHAUSTED' ||
        /quota|rate.?limit/i.test(errMsg)
      ) {
        return res.status(429).json({
          error: 'Quantum AI is briefly busy — please try again in a few seconds.',
          code: 'rate_limited',
        });
      }

      if (geminiRes.status === 401 || geminiRes.status === 403) {
        return res.status(502).json({
          error: 'AI service authentication error. Please try again later.',
          code: 'auth_error',
        });
      }

      return res.status(502).json({
        error: 'Quantum AI could not generate a response right now. Please try again shortly.',
        code: 'upstream_error',
      });
    }

    const reply = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p?.text || '')
      .join('')
      .trim();

    if (!reply) {
      return res.status(502).json({
        error: 'Quantum AI returned an empty reply. Try rephrasing your question.',
        code: 'empty_reply',
      });
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ reply, model: GEMINI_MODEL });
  } catch {
    return res.status(502).json({
      error: 'Quantum AI is briefly unreachable — please try again in a few seconds.',
      code: 'network_error',
    });
  }
}
