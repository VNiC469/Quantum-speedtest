// Client-side BYOK (Bring Your Own Key) Gemini REST client.
// API keys are stored strictly in the user's browser localStorage and never hardcoded or logged.
import { formatMs, formatSpeed } from './format';

const KEY_STORAGE = 'quantum_gemini_api_key_v1';
const MODEL_STORAGE = 'quantum_gemini_model_v1';
const CUSTOM_MODEL_STORAGE = 'quantum_gemini_custom_model_v1';

export const GEMINI_MODEL_OPTIONS = [
  {
    id: 'gemini-2.5-flash',
    label: 'gemini-2.5-flash',
    tier: 'Free / Fast tier',
  },
  {
    id: 'gemini-2.5-pro',
    label: 'gemini-2.5-pro',
    tier: 'Pro / Paid tier',
  },
  {
    id: 'gemini-2.0-flash-lite',
    label: 'gemini-2.0-flash-lite',
    tier: 'Lightest quota fallback',
  },
  {
    id: 'custom',
    label: 'Custom model name…',
    tier: 'Enter any plan model ID',
  },
];

export function loadGeminiSettings() {
  try {
    const apiKey = localStorage.getItem(KEY_STORAGE) || '';
    const modelOption = localStorage.getItem(MODEL_STORAGE) || 'gemini-2.5-flash';
    const customModel = localStorage.getItem(CUSTOM_MODEL_STORAGE) || '';
    return { apiKey, modelOption, customModel };
  } catch {
    return { apiKey: '', modelOption: 'gemini-2.5-flash', customModel: '' };
  }
}

export function saveGeminiSettings({ apiKey, modelOption, customModel }) {
  try {
    if (apiKey) localStorage.setItem(KEY_STORAGE, apiKey.trim());
    else localStorage.removeItem(KEY_STORAGE);
    localStorage.setItem(MODEL_STORAGE, modelOption || 'gemini-2.5-flash');
    localStorage.setItem(CUSTOM_MODEL_STORAGE, (customModel || '').trim());
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function resolveModelId(modelOption, customModel) {
  if (modelOption === 'custom') {
    const trimmed = (customModel || '').trim();
    return trimmed || 'gemini-2.5-flash';
  }
  return modelOption || 'gemini-2.5-flash';
}

export function buildDiagnosticsSystemPrompt({
  hasResult,
  downloadMbps,
  uploadMbps,
  pingMs,
  jitterMs,
  unit = 'Mbps',
  serverLabel,
  serverMode,
  ispDisplay,
  securityLabel,
  qualityItems = [],
}) {
  const base = [
    'You are Quantum AI Assistant, a friendly, concise, and practical internet performance & networking expert built into the Quantum Internet Speed Test web app.',
    'Keep answers clear, structured with short bullets when helpful, and tailored specifically to the user’s measured speed test numbers below.',
    'Avoid fluff and never ask the user to paste secrets or API keys.',
  ];

  if (!hasResult) {
    base.push(
      '',
      'LATEST TEST STATUS: No speed test has completed yet in this session.',
      `Current settings: Unit=${unit}, Selected Server=${serverLabel || 'Auto'}, Security=${securityLabel || 'Unknown'}, Detected ISP=${ispDisplay || 'Unknown'}.`,
      'If the user asks about their own speed or ping, answer generally and briefly suggest running the GO speed test for personalized diagnostics.'
    );
    return base.join('\n');
  }

  const qualityLines = qualityItems.map(
    (item) => `- ${item.title}: ${item.tier.label} (Runs smoothly: ${item.smoothly}; May lag: ${item.mayLag})`
  );

  base.push(
    '',
    'LATEST QUANTUM SPEED TEST RESULTS:',
    `- Download: ${formatSpeed(downloadMbps, unit)} ${unit} (${formatSpeed(downloadMbps, 'Mbps')} Mbps)`,
    `- Upload: ${formatSpeed(uploadMbps, unit)} ${unit} (${formatSpeed(uploadMbps, 'Mbps')} Mbps)`,
    `- Ping (median): ${formatMs(pingMs)} ms`,
    `- Jitter (avg consecutive deviation): ${formatMs(jitterMs)} ms`,
    `- Server: ${serverLabel || 'Cloudflare CDN — Global Edge'} (${serverMode === 'manual' ? 'Manual' : 'Auto'})`,
    `- Detected ISP / Network: ${ispDisplay || 'Unavailable'}`,
    `- Connection Security: ${securityLabel || 'Unknown'}`,
    '',
    'QUALITY BREAKDOWN TIERS:',
    ...qualityLines
  );

  return base.join('\n');
}

export function getFallbackNoKeyReply({ hasResult, downloadMbps, uploadMbps, pingMs, jitterMs, unit }) {
  if (!hasResult) {
    return (
      'Add your own free Gemini API key in Settings (gear icon above) to unlock live, personalized troubleshooting with Quantum AI Assistant.\n\n' +
      'You can get a key in seconds at https://aistudio.google.com/app/apikey — it stays stored strictly in your browser.'
    );
  }
  return (
    `Here is a quick snapshot of your latest run:\n` +
    `• Download: ${formatSpeed(downloadMbps, unit)} ${unit}\n` +
    `• Upload: ${formatSpeed(uploadMbps, unit)} ${unit}\n` +
    `• Ping: ${formatMs(pingMs)} ms  •  Jitter: ${formatMs(jitterMs)} ms\n\n` +
    `To ask follow-up questions (like fixing high ping, bufferbloat, or 4K streaming), open Settings (gear icon above) and paste your Gemini API key from https://aistudio.google.com/app/apikey.`
  );
}

export async function askGemini({ apiKey, model, systemPrompt, history, userMessage }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const contents = [
    ...history
      .filter((m) => m.role === 'user' || m.role === 'model')
      .slice(-10)
      .map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      })),
    {
      role: 'user',
      parts: [{ text: userMessage }],
    },
  ];

  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey.trim(),
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents,
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 700,
        },
      }),
    });
  } catch {
    const err = new Error('Network error contacting Gemini API. Check your connection and try again.');
    err.kind = 'network';
    throw err;
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const apiMsg = data?.error?.message || `HTTP ${res.status}`;
    const statusStr = data?.error?.status || '';

    if (res.status === 429 || statusStr === 'RESOURCE_EXHAUSTED' || /quota|rate.?limit/i.test(apiMsg)) {
      const err = new Error(
        `You hit your Gemini plan's rate limit or quota on "${model}". Wait a moment or switch to a lighter model (like gemini-2.5-flash or gemini-2.0-flash-lite) in Settings.`
      );
      err.kind = 'quota';
      throw err;
    }

    if (res.status === 401 || res.status === 403 || /api key/i.test(apiMsg)) {
      const err = new Error(
        'Invalid or unauthorized Gemini API key. Double-check your key in Settings (get one at aistudio.google.com/app/apikey).'
      );
      err.kind = 'auth';
      throw err;
    }

    if (res.status === 404 || /not found|not supported/i.test(apiMsg)) {
      const err = new Error(
        `Model "${model}" wasn't found for your Gemini plan. Open Settings and switch to gemini-2.5-flash or another available model.`
      );
      err.kind = 'model';
      throw err;
    }

    const err = new Error(`Gemini API error: ${apiMsg}`);
    err.kind = 'api';
    throw err;
  }

  const text = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p?.text || '')
    .join('')
    .trim();

  if (!text) {
    const err = new Error('Gemini returned an empty response. Try rephrasing your question.');
    err.kind = 'empty';
    throw err;
  }

  return text;
}
