// Client helper for Quantum AI Assistant.
// Sends requests to the Vercel Serverless proxy (/api/chat) so zero API keys live in frontend code,
// and falls back seamlessly to smart built-in diagnostics when /api/chat is unreachable (e.g. localhost).
import { formatMs, formatSpeed } from './format';

export async function askQuantumAi({ message, testResult, history }) {
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        testResult,
        history: history.slice(-10).map((m) => ({ role: m.role, text: m.text })),
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      // Static dev server / localhost returned HTML instead of JSON serverless response
      return {
        reply: generateLocalDiagnosticReply(message, testResult),
        source: 'local',
      };
    }

    const data = await res.json();

    if (res.status === 429 || data?.code === 'rate_limited') {
      return {
        reply: data?.error || 'Quantum AI is briefly busy — please try again in a few seconds.',
        source: 'rate_limit',
        isError: true,
      };
    }

    if (res.status === 503 && data?.code === 'missing_key') {
      // Server key not yet configured on Vercel — give smart local diagnostics gracefully
      return {
        reply: generateLocalDiagnosticReply(message, testResult),
        source: 'local',
      };
    }

    if (!res.ok || !data?.reply) {
      return {
        reply: generateLocalDiagnosticReply(message, testResult),
        source: 'local',
      };
    }

    return {
      reply: data.reply,
      source: 'gemini',
    };
  } catch {
    return {
      reply: generateLocalDiagnosticReply(message, testResult),
      source: 'local',
    };
  }
}

export function generateLocalDiagnosticReply(question, testResult) {
  const q = (question || '').toLowerCase();
  const hasResult =
    testResult &&
    Number.isFinite(testResult.downloadMbps) &&
    Number.isFinite(testResult.uploadMbps) &&
    Number.isFinite(testResult.pingMs);

  const unit = testResult?.unit || 'Mbps';
  const dl = hasResult ? Number(testResult.downloadMbps) : 0;
  const ul = hasResult ? Number(testResult.uploadMbps) : 0;
  const ping = hasResult ? Number(testResult.pingMs) : 0;
  const jitter = hasResult && Number.isFinite(testResult.jitterMs) ? Number(testResult.jitterMs) : 0;

  const dlStr = hasResult ? `${formatSpeed(dl, unit)} ${unit}` : '';
  const ulStr = hasResult ? `${formatSpeed(ul, unit)} ${unit}` : '';
  const pingStr = hasResult ? `${formatMs(ping)} ms` : '';
  const jitterStr = hasResult ? `${formatMs(jitter)} ms` : '';

  // Bufferbloat / congestion
  if (/bufferbloat|spike|congest|under load/.test(q)) {
    return (
      (hasResult
        ? `Your latest test measured ${pingStr} ping and ${jitterStr} jitter. `
        : '') +
      `To fix bufferbloat:\n` +
      `• Pause heavy downloads, game updates, or cloud backups during calls/gaming.\n` +
      `• Enable QoS / SQM (CAKE or fq_codel) in your router settings to prioritize latency-sensitive traffic.\n` +
      `• Use a wired Ethernet cable instead of congested 2.4 GHz Wi-Fi.\n` +
      `• If possible, switch to a modern router supporting Smart Queue Management.`
    );
  }

  // Ping / Jitter / Gaming
  if (/ping|latency|jitter|gam|fps|lag|ms\b/.test(q)) {
    if (!hasResult) {
      return (
        'High ping is usually caused by Wi-Fi interference, background uploads/downloads, or long routing distance to the server. ' +
        'Press GO to run a quick test so I can inspect your exact ping and jitter.'
      );
    }
    const verdict =
      ping <= 25 && jitter <= 8
        ? `Your latency is excellent (${pingStr} ping, ${jitterStr} jitter) — great for competitive FPS and fast-paced online gaming.`
        : ping <= 60 && jitter <= 20
        ? `Your latency is solid (${pingStr} ping, ${jitterStr} jitter) for most online games, though slight spikes are possible on wireless.`
        : `Your latency is elevated (${pingStr} ping, ${jitterStr} jitter), which can cause noticeable lag or rubber-banding in real-time games.`;
    return (
      `${verdict}\n\nQuick fixes:\n` +
      `• Move closer to your router or connect via Ethernet.\n` +
      `• Switch from 2.4 GHz to 5 GHz / 6 GHz Wi-Fi.\n` +
      `• Close background downloads, cloud syncs, or 4K streams on other devices.`
    );
  }

  // 4K / Streaming
  if (/4k|hdr|8k|stream|netflix|youtube|movie|video|buffer/.test(q)) {
    if (!hasResult) {
      return (
        '4K HDR streaming typically needs 25+ Mbps stable download speed per screen (50+ Mbps for multiple 4K devices). ' +
        'Press GO to check if your connection handles it smoothly.'
      );
    }
    if (dl >= 50 && jitter <= 25) {
      return `Yes! At ${dlStr} download and ${jitterStr} jitter, your connection can easily handle multiple 4K HDR streams simultaneously with minimal buffering.`;
    }
    if (dl >= 25) {
      return `Yes for a single 4K stream — ${dlStr} download is enough for 4K UHD. However, ${jitter > 25 ? `your higher jitter (${jitterStr}) may slow seeking or live streams` : 'multiple simultaneous 4K screens may compete for bandwidth'}.`;
    }
    if (dl >= 10) {
      return `At ${dlStr} download, 1080p Full HD will run smoothly, while 4K HDR (25+ Mbps recommended) may pause to buffer.`;
    }
    return `At ${dlStr} download, stick to 480p–720p for smooth playback; 1080p and 4K will likely buffer frequently.`;
  }

  // Video calling / Upload
  if (/call|zoom|meet|teams|upload|discord|screen.?share/.test(q)) {
    if (!hasResult) {
      return (
        'Smooth 1080p HD group video calls typically need at least 10 Mbps download, 5+ Mbps upload, and low jitter (< 20 ms). ' +
        'Press GO to test your exact upload and stability.'
      );
    }
    if (dl >= 25 && ul >= 10 && ping <= 45 && jitter <= 15) {
      return `Your connection looks great for HD video calls (${dlStr} down / ${ulStr} up, ${pingStr} ping, ${jitterStr} jitter), including screen sharing and group meetings.`;
    }
    return (
      `For video calls, you measured ${dlStr} down, ${ulStr} up, ${pingStr} ping, and ${jitterStr} jitter.\n` +
      `${ul < 5 ? '• Your upload speed is the main bottleneck — try turning off camera or closing cloud backups during calls.\n' : ''}` +
      `${jitter > 25 ? '• Elevated jitter can cause choppy audio — switch to 5 GHz Wi-Fi or Ethernet if possible.\n' : ''}` +
      `• Keep background downloads paused during meetings for the clearest audio and video.`
    );
  }

  // Improve speed / Wi-Fi
  if (/improve|slow|fix|faster|wifi|wi-fi|boost|speed/.test(q)) {
    return (
      (hasResult ? `Based on your ${dlStr} down / ${ulStr} up (${pingStr} ping): ` : '') +
      `Here are the fastest ways to boost your speed:\n` +
      `• Use 5 GHz / 6 GHz Wi-Fi (or Ethernet for maximum speed and stability).\n` +
      `• Move closer to your router and keep it away from thick walls or metal objects.\n` +
      `• Reboot your modem/router to clear congestion and refresh your connection.\n` +
      `• Pause heavy downloads, torrent clients, and cloud syncs, then retest.`
    );
  }

  // Default summary
  if (!hasResult) {
    return (
      'Press GO to run a speed test first! Once complete, I can diagnose your Download, Upload, Ping, Jitter, and tell you exactly what runs smoothly.'
    );
  }

  return (
    `Your latest Quantum test summary:\n` +
    `• Download: ${dlStr}  •  Upload: ${ulStr}\n` +
    `• Ping: ${pingStr}  •  Jitter: ${jitterStr}\n\n` +
    `Ask me things like "Why is my ping high?", "Is this good for 4K streaming?", "How do I fix bufferbloat?", or "How do I improve my speed?".`
  );
}
