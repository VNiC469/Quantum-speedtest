export function convertSpeed(mbps, unit) {
  if (mbps == null || !Number.isFinite(mbps)) return 0;
  return unit === 'MB/s' ? mbps / 8 : mbps;
}

export function formatSpeed(mbps, unit = 'Mbps', decimals) {
  if (mbps == null || !Number.isFinite(mbps)) return '—';
  const val = convertSpeed(mbps, unit);
  if (decimals !== undefined) return val.toFixed(decimals);
  if (val >= 1000) return val.toFixed(0);
  if (val >= 100) return val.toFixed(1);
  return val.toFixed(2);
}

export function formatMs(ms) {
  if (ms == null || !Number.isFinite(ms)) return '—';
  if (ms >= 100) return ms.toFixed(0);
  if (ms >= 10) return ms.toFixed(1);
  return ms.toFixed(1);
}

export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function getJitterRating(jitterMs) {
  if (jitterMs == null || !Number.isFinite(jitterMs)) return null;
  if (jitterMs < 3) return { label: 'Ultra Stable', color: 'text-emerald-400' };
  if (jitterMs < 10) return { label: 'Stable', color: 'text-cyan-400' };
  if (jitterMs < 25) return { label: 'Fair', color: 'text-amber-400' };
  return { label: 'Unstable', color: 'text-rose-400' };
}

export function getPingRating(pingMs) {
  if (pingMs == null || !Number.isFinite(pingMs)) return null;
  if (pingMs < 15) return { label: 'Excellent', color: 'text-emerald-400' };
  if (pingMs < 40) return { label: 'Good', color: 'text-cyan-400' };
  if (pingMs < 80) return { label: 'Moderate', color: 'text-amber-400' };
  return { label: 'High Latency', color: 'text-rose-400' };
}

export function formatTimestamp(ts) {
  const date = new Date(ts);
  const now = new Date();
  const diffSec = Math.floor((now - date) / 1000);

  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;

  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
