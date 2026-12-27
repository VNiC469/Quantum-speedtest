// 5-tier Connection Quality Breakdown scoring engine
// Tiers: 1 = Very Poor, 2 = Poor, 3 = Average, 4 = Good, 5 = Great
// Each factor returns concrete "Runs Smoothly" and "May Buffer / Lag" capability lists
// tailored to the measured Download, Upload, Ping, and Jitter.

export const QUALITY_TIERS = {
  1: {
    score: 1,
    label: 'Very Poor',
    text: 'text-rose-400',
    bar: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.45)]',
    badge: 'border-rose-500/35 bg-rose-500/12 text-rose-300',
    border: 'border-rose-500/20',
  },
  2: {
    score: 2,
    label: 'Poor',
    text: 'text-orange-400',
    bar: 'bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.4)]',
    badge: 'border-orange-500/35 bg-orange-500/12 text-orange-300',
    border: 'border-orange-500/20',
  },
  3: {
    score: 3,
    label: 'Average',
    text: 'text-amber-400',
    bar: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.38)]',
    badge: 'border-amber-400/35 bg-amber-500/12 text-amber-300',
    border: 'border-amber-400/20',
  },
  4: {
    score: 4,
    label: 'Good',
    text: 'text-cyan-400',
    bar: 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.4)]',
    badge: 'border-cyan-400/35 bg-cyan-500/12 text-cyan-300',
    border: 'border-cyan-400/20',
  },
  5: {
    score: 5,
    label: 'Great',
    text: 'text-emerald-400',
    bar: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.45)]',
    badge: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300',
    border: 'border-emerald-400/20',
  },
};

function scoreBrowsing(downloadMbps, pingMs) {
  let score = 1;
  if (downloadMbps >= 50 && pingMs <= 35) score = 5;
  else if (downloadMbps >= 20 && pingMs <= 75) score = 4;
  else if (downloadMbps >= 8 && pingMs <= 130) score = 3;
  else if (downloadMbps >= 2 && pingMs <= 250) score = 2;

  let smoothly;
  let mayLag;

  if (score === 5) {
    smoothly = 'Multi-tab web apps, instant news & social feeds, large PDF downloads';
    mayLag =
      downloadMbps < 150
        ? 'Simultaneous multi-gigabyte file syncs across many devices'
        : 'None under typical browsing (only remote origin slowness)';
  } else if (score === 4) {
    smoothly = 'Everyday browsing, cloud docs, shopping & high-res image feeds';
    mayLag =
      pingMs > 40
        ? `Real-time dashboards & rapid tab reloads (${pingMs.toFixed(0)} ms ping)`
        : 'Very heavy media-rich pages while downloading large files';
  } else if (score === 3) {
    smoothly = 'Text articles, email, lightweight web apps & standard search';
    mayLag =
      pingMs > 75
        ? `Initial page loads & interactive sites (${pingMs.toFixed(0)} ms ping)`
        : 'Heavy SPAs, auto-playing video feeds & multi-tab media';
  } else if (score === 2) {
    smoothly = 'Basic text sites, messaging & low-media web pages';
    mayLag = 'Image-heavy sites, cloud editors & large page assets';
  } else {
    smoothly = 'Cached or minimal plain-text pages only';
    mayLag = 'Most modern websites, web apps & image/script loads';
  }

  return { id: 'browsing', title: 'Browsing', tier: QUALITY_TIERS[score], smoothly, mayLag };
}

function scoreGaming(downloadMbps, uploadMbps, pingMs, jitterMs) {
  let score = 1;
  if (pingMs <= 20 && jitterMs <= 5 && downloadMbps >= 15 && uploadMbps >= 3) score = 5;
  else if (pingMs <= 45 && jitterMs <= 12 && downloadMbps >= 10 && uploadMbps >= 2) score = 4;
  else if (pingMs <= 80 && jitterMs <= 25 && downloadMbps >= 5 && uploadMbps >= 1) score = 3;
  else if (pingMs <= 150 && jitterMs <= 50) score = 2;

  let smoothly;
  let mayLag;

  if (score === 5) {
    smoothly = 'Competitive FPS, MOBAs, fighting games & low-latency voice chat';
    mayLag = 'Cross-continent servers or cloud gaming on congested Wi-Fi';
  } else if (score === 4) {
    smoothly = 'Online shooters, co-op RPGs, racing & Discord voice';
    mayLag =
      jitterMs > 6
        ? `High-tick competitive FPS during jitter spikes (${jitterMs.toFixed(1)} ms)`
        : 'Ultra-fast twitch esports & distant game regions';
  } else if (score === 3) {
    smoothly = 'Turn-based strategy, MMOs, casual co-op & indie multiplayer';
    mayLag =
      jitterMs > 12
        ? `Fast-paced FPS & rubber-banding (${jitterMs.toFixed(1)} ms jitter)`
        : `Competitive shooters & cloud gaming (${pingMs.toFixed(0)} ms ping)`;
  } else if (score === 2) {
    smoothly = 'Offline/single-player games with cloud saves & turn-based play';
    mayLag =
      jitterMs > 25
        ? `Real-time matches & shooters (${jitterMs.toFixed(0)} ms jitter)`
        : `Fast-paced FPS & fighting games (${pingMs.toFixed(0)} ms ping)`;
  } else {
    smoothly = 'Offline play & asynchronous turn-based games only';
    mayLag =
      jitterMs > 50
        ? `Any real-time multiplayer (${jitterMs.toFixed(0)} ms jitter spikes)`
        : 'Competitive FPS, MOBAs & cloud streaming games';
  }

  return { id: 'gaming', title: 'Gaming', tier: QUALITY_TIERS[score], smoothly, mayLag };
}

function scoreStreaming(downloadMbps, jitterMs) {
  let score = 1;
  if (downloadMbps >= 50 && jitterMs <= 20) score = 5;
  else if (downloadMbps >= 25 && jitterMs <= 35) score = 4;
  else if (downloadMbps >= 10) score = 3;
  else if (downloadMbps >= 3) score = 2;

  let smoothly;
  let mayLag;

  if (score === 5) {
    smoothly = 'Multiple 4K HDR streams, high-bitrate live sports & lossless audio';
    mayLag =
      downloadMbps < 120
        ? 'Raw 8K60 multi-stream or simultaneous 4K household downloads'
        : 'Uncompressed 8K live feeds over weak or distant Wi-Fi';
  } else if (score === 4) {
    smoothly = 'Single 4K UHD stream, multiple 1080p HD feeds & live Twitch/YouTube';
    mayLag =
      jitterMs > 20
        ? `Instant 4K seeking & buffer recovery (${jitterMs.toFixed(0)} ms jitter)`
        : 'Multiple simultaneous 4K HDR streams or 8K playback';
  } else if (score === 3) {
    smoothly = '1080p Full HD streaming, podcasts & music across 1–2 devices';
    mayLag =
      jitterMs > 25
        ? `4K UHD playback & live 60fps streams (${jitterMs.toFixed(0)} ms jitter)`
        : '4K HDR movies & simultaneous household HD streams';
  } else if (score === 2) {
    smoothly = '480p–720p SD/HD video & audio/podcast streaming';
    mayLag = '1080p Full HD, live sports & skipping forward in videos';
  } else {
    smoothly = 'Audio-only music & low-bitrate podcasts';
    mayLag = 'Standard 480p/720p video playback & live streams';
  }

  return { id: 'streaming', title: 'Streaming', tier: QUALITY_TIERS[score], smoothly, mayLag };
}

function scoreVideoCalling(downloadMbps, uploadMbps, pingMs, jitterMs) {
  let score = 1;
  if (downloadMbps >= 25 && uploadMbps >= 10 && pingMs <= 40 && jitterMs <= 12) score = 5;
  else if (downloadMbps >= 10 && uploadMbps >= 5 && pingMs <= 80 && jitterMs <= 25) score = 4;
  else if (downloadMbps >= 4 && uploadMbps >= 2 && pingMs <= 140 && jitterMs <= 45) score = 3;
  else if (downloadMbps >= 1.5 && uploadMbps >= 0.7) score = 2;

  let smoothly;
  let mayLag;

  if (score === 5) {
    smoothly = '1080p HD group calls, smooth screen sharing & crisp real-time audio';
    mayLag =
      uploadMbps < 25
        ? '4K screen sharing while broadcasting multiple camera feeds'
        : 'Only large multi-user webinars on busy Wi-Fi';
  } else if (score === 4) {
    smoothly = '720p–1080p HD 1-on-1 & group calls with standard screen share';
    mayLag =
      jitterMs > 12
        ? `Brief audio dips during jitter spikes (${jitterMs.toFixed(1)} ms)`
        : '4K screen sharing & heavy simultaneous uploads';
  } else if (score === 3) {
    smoothly = '720p 1-on-1 video calls & clear voice-only meetings';
    mayLag =
      uploadMbps < 5
        ? `HD group calls & sharp screen sharing (${uploadMbps.toFixed(1)} Mbps up)`
        : `Large gallery views & rapid back-and-forth (${pingMs.toFixed(0)} ms ping)`;
  } else if (score === 2) {
    smoothly = 'Voice-only calls & low-res 360p 1-on-1 video';
    mayLag =
      jitterMs > 45
        ? `Audio choppiness & lip-sync drift (${jitterMs.toFixed(0)} ms jitter)`
        : 'Group video calls, virtual backgrounds & screen sharing';
  } else {
    smoothly = 'Text chat & intermittent low-bitrate voice calls';
    mayLag =
      jitterMs > 45
        ? `Frequent dropouts & frozen video (${jitterMs.toFixed(0)} ms jitter)`
        : 'Any live video feed, screen share or group meeting';
  }

  return { id: 'video-calling', title: 'Video Calling', tier: QUALITY_TIERS[score], smoothly, mayLag };
}

export function computeQualityBreakdown({ downloadMbps, uploadMbps, pingMs, jitterMs }) {
  const dl = Number.isFinite(downloadMbps) ? downloadMbps : 0;
  const ul = Number.isFinite(uploadMbps) ? uploadMbps : 0;
  const ping = Number.isFinite(pingMs) ? pingMs : 999;
  const jitter = Number.isFinite(jitterMs) ? jitterMs : 999;

  return [
    scoreBrowsing(dl, ping),
    scoreGaming(dl, ul, ping, jitter),
    scoreStreaming(dl, jitter),
    scoreVideoCalling(dl, ul, ping, jitter),
  ];
}
