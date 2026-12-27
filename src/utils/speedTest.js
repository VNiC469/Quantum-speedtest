// Core Frontend-Only Speed-Testing Engine
// Measures real WAN / ISP throughput directly against public Cloudflare Speed Test CDN endpoints.

export const CDN_CONFIG = {
  label: 'Cloudflare Speed Test CDN',
  sublabel: 'Direct WAN / ISP measurement',
  pingUrl: () => `https://speed.cloudflare.com/__down?bytes=0&r=${cacheBust()}`,
  downloadUrl: (bytes) => `https://speed.cloudflare.com/__down?bytes=${bytes}&r=${cacheBust()}`,
  uploadUrl: () => `https://speed.cloudflare.com/__up?r=${cacheBust()}`,
  downloadChunkBytes: 15 * 1024 * 1024, // 15 MB per stream request
  uploadChunkBytes: 2 * 1024 * 1024, // 2 MB uncompressible random payload
  streams: 4,
  durationMs: 9000,
  warmupMs: 1000,
};

function cacheBust() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

// Web Crypto getRandomValues() has a 65,536-byte limit per call.
// Build an uncompressible random Uint8Array payload in 64 KB blocks so compression cannot cheat.
export function createRandomPayload(byteLength) {
  const buffer = new Uint8Array(byteLength);
  const blockSize = 65536;
  for (let offset = 0; offset < byteLength; offset += blockSize) {
    const end = Math.min(offset + blockSize, byteLength);
    crypto.getRandomValues(buffer.subarray(offset, end));
  }
  return buffer;
}

export function calculateMedian(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Average absolute deviation between consecutive pings
export function calculateJitter(samples) {
  if (samples.length < 2) return 0;
  let totalDiff = 0;
  for (let i = 1; i < samples.length; i += 1) {
    totalDiff += Math.abs(samples[i] - samples[i - 1]);
  }
  return totalDiff / (samples.length - 1);
}

// Lightweight reachability probe for status indicator
export async function probeServer(timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = performance.now();

  try {
    const res = await fetch(CDN_CONFIG.pingUrl(), {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return { ok: false, latencyMs: null, error: `HTTP ${res.status}` };
    await res.arrayBuffer();
    return { ok: true, latencyMs: Math.round(performance.now() - start) };
  } catch (err) {
    return {
      ok: false,
      latencyMs: null,
      error: err?.name === 'AbortError' ? 'Timed out' : err?.message || 'Unreachable',
    };
  } finally {
    clearTimeout(timer);
  }
}

function isAbortError(err) {
  return err?.name === 'AbortError' || err?.message === 'Test cancelled';
}

// Phase 1: Download — 4 parallel fetch streams for ~9s, discarding first 1s TCP slow-start
export async function runDownloadTest({ signal, onProgress }) {
  const { durationMs, warmupMs, streams, downloadChunkBytes } = CDN_CONFIG;

  const testController = new AbortController();
  const onOuterAbort = () => testController.abort();
  signal?.addEventListener('abort', onOuterAbort, { once: true });

  const startTime = performance.now();
  let totalBytes = 0;
  let postWarmupBytes = 0;
  let peakMbps = 0;
  const series = [];
  const snapshots = [{ t: 0, bytes: 0 }];
  let stopped = false;

  const recordBytes = (delta) => {
    totalBytes += delta;
    if (performance.now() - startTime >= warmupMs) {
      postWarmupBytes += delta;
    }
  };

  const workers = Array.from({ length: streams }, async () => {
    while (!stopped && !testController.signal.aborted) {
      try {
        const res = await fetch(CDN_CONFIG.downloadUrl(downloadChunkBytes), {
          method: 'GET',
          cache: 'no-store',
          signal: testController.signal,
        });
        if (!res.ok) {
          throw new Error(`Download failed (HTTP ${res.status})`);
        }
        const reader = res.body?.getReader();
        if (!reader) {
          const buf = await res.arrayBuffer();
          recordBytes(buf.byteLength);
          continue;
        }
        while (!stopped && !testController.signal.aborted) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value?.byteLength) {
            recordBytes(value.byteLength);
          }
        }
      } catch (err) {
        if (stopped || testController.signal.aborted || isAbortError(err)) {
          break;
        }
        throw err;
      }
    }
  });

  let sampleError = null;
  const sampler = new Promise((resolve) => {
    const interval = setInterval(() => {
      if (signal?.aborted) {
        clearInterval(interval);
        stopped = true;
        testController.abort();
        resolve();
        return;
      }

      const elapsedMs = performance.now() - startTime;
      snapshots.push({ t: elapsedMs, bytes: totalBytes });

      // Rolling 600ms window for smooth instantaneous Mbps tracking
      const windowStart = elapsedMs - 600;
      let ref = snapshots[0];
      for (let i = snapshots.length - 1; i >= 0; i -= 1) {
        if (snapshots[i].t <= windowStart) {
          ref = snapshots[i];
          break;
        }
      }
      const dtSec = Math.max(0.05, (elapsedMs - ref.t) / 1000);
      const instantMbps = Math.max(0, ((totalBytes - ref.bytes) * 8) / (dtSec * 1e6));

      const isWarmup = elapsedMs < warmupMs;
      let avgMbps = instantMbps;
      if (!isWarmup) {
        const measuredSec = Math.max(0.1, (elapsedMs - warmupMs) / 1000);
        avgMbps = (postWarmupBytes * 8) / (measuredSec * 1e6);
        peakMbps = Math.max(peakMbps, instantMbps);
      }

      series.push({
        t: elapsedMs / 1000,
        mbps: instantMbps,
        isWarmup,
      });

      onProgress?.({
        currentMbps: instantMbps,
        avgMbps,
        peakMbps,
        progress: Math.min(1, elapsedMs / durationMs),
        elapsedSec: elapsedMs / 1000,
        isWarmup,
        bytesTransferred: totalBytes,
        series: [...series],
      });

      if (elapsedMs >= durationMs) {
        clearInterval(interval);
        stopped = true;
        testController.abort();
        resolve();
      }
    }, 100);
  });

  try {
    await sampler;
    await Promise.allSettled(workers).then((results) => {
      for (const r of results) {
        if (r.status === 'rejected' && !isAbortError(r.reason)) {
          sampleError = r.reason;
        }
      }
    });
  } finally {
    stopped = true;
    testController.abort();
    signal?.removeEventListener('abort', onOuterAbort);
  }

  if (signal?.aborted) {
    throw new DOMException('Test cancelled', 'AbortError');
  }
  if (sampleError && postWarmupBytes === 0) {
    throw new Error(`Could not reach Cloudflare CDN for download (${sampleError.message}).`);
  }
  if (totalBytes === 0) {
    throw new Error('Could not reach Cloudflare Speed Test CDN. Check your internet connection.');
  }

  const finalElapsedMs = performance.now() - startTime;
  const measuredSec = Math.max(0.25, (finalElapsedMs - warmupMs) / 1000);
  const finalMbps = (postWarmupBytes * 8) / (measuredSec * 1e6);

  return {
    mbps: finalMbps,
    peakMbps: Math.max(peakMbps, finalMbps),
    bytesTransferred: totalBytes,
    series,
  };
}

// Phase 2: Ping & Jitter — 1 warm-up + 10 sequential requests
export async function runPingTest({ signal, onProgress }) {
  const TOTAL_PINGS = 10;
  const samples = [];

  try {
    const warmRes = await fetch(CDN_CONFIG.pingUrl(), {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
    if (!warmRes.ok) {
      throw new Error(`Cloudflare CDN returned HTTP ${warmRes.status}`);
    }
    await warmRes.arrayBuffer();
  } catch (err) {
    if (isAbortError(err)) throw err;
    throw new Error(`Could not reach Cloudflare CDN (${err?.message || 'network error'}).`);
  }

  for (let i = 0; i < TOTAL_PINGS; i += 1) {
    if (signal?.aborted) throw new DOMException('Test cancelled', 'AbortError');

    const start = performance.now();
    const res = await fetch(CDN_CONFIG.pingUrl(), {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
    if (!res.ok) {
      throw new Error(`Ping request failed (HTTP ${res.status})`);
    }
    await res.arrayBuffer();
    const rtt = Math.max(0.1, performance.now() - start);
    samples.push(rtt);

    const median = calculateMedian(samples);
    const jitter = calculateJitter(samples);

    onProgress?.({
      index: i + 1,
      total: TOTAL_PINGS,
      latestMs: rtt,
      medianMs: median,
      jitterMs: jitter,
      progress: (i + 1) / TOTAL_PINGS,
      samples: [...samples],
    });

    if (i < TOTAL_PINGS - 1) {
      await delay(75, signal);
    }
  }

  return {
    pingMs: calculateMedian(samples),
    jitterMs: calculateJitter(samples),
    samples,
  };
}

// Phase 3: Upload — 4 parallel XMLHttpRequest streams using upload.onprogress
export async function runUploadTest({ signal, onProgress }) {
  const { durationMs, warmupMs, streams, uploadChunkBytes } = CDN_CONFIG;

  const payload = createRandomPayload(uploadChunkBytes);
  const payloadBlob = new Blob([payload], { type: 'application/octet-stream' });

  const startTime = performance.now();
  let totalBytes = 0;
  let postWarmupBytes = 0;
  let peakMbps = 0;
  let stopped = false;
  let firstError = null;
  const activeXhrs = new Set();
  const series = [];
  const snapshots = [{ t: 0, bytes: 0 }];

  const recordDelta = (delta) => {
    if (delta <= 0) return;
    totalBytes += delta;
    if (performance.now() - startTime >= warmupMs) {
      postWarmupBytes += delta;
    }
  };

  const abortAll = () => {
    stopped = true;
    for (const xhr of activeXhrs) {
      try {
        xhr.abort();
      } catch {
        // Ignore abort errors on closed XHRs
      }
    }
    activeXhrs.clear();
  };

  const onOuterAbort = () => abortAll();
  signal?.addEventListener('abort', onOuterAbort, { once: true });

  const sendSingleUpload = () =>
    new Promise((resolve) => {
      if (stopped || signal?.aborted) {
        resolve();
        return;
      }

      const xhr = new XMLHttpRequest();
      let lastLoaded = 0;
      activeXhrs.add(xhr);

      xhr.open('POST', CDN_CONFIG.uploadUrl(), true);
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');

      xhr.upload.onprogress = (event) => {
        if (stopped) return;
        const delta = event.loaded - lastLoaded;
        lastLoaded = event.loaded;
        recordDelta(delta);
      };

      const finish = (err) => {
        activeXhrs.delete(xhr);
        if (err && !stopped && !signal?.aborted) {
          firstError = firstError || err;
        }
        resolve();
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          if (!stopped && lastLoaded < payload.byteLength) {
            recordDelta(payload.byteLength - lastLoaded);
          }
          finish();
        } else {
          finish(new Error(`Upload failed (HTTP ${xhr.status})`));
        }
      };

      xhr.onerror = () => finish(new Error('Network error during upload'));
      xhr.onabort = () => finish();

      try {
        xhr.send(payloadBlob);
      } catch (err) {
        finish(err);
      }
    });

  const workers = Array.from({ length: streams }, async () => {
    while (!stopped && !signal?.aborted) {
      await sendSingleUpload();
      if (firstError && totalBytes === 0) break;
    }
  });

  const sampler = new Promise((resolve) => {
    const interval = setInterval(() => {
      if (signal?.aborted) {
        clearInterval(interval);
        abortAll();
        resolve();
        return;
      }

      const elapsedMs = performance.now() - startTime;
      snapshots.push({ t: elapsedMs, bytes: totalBytes });

      const windowStart = elapsedMs - 600;
      let ref = snapshots[0];
      for (let i = snapshots.length - 1; i >= 0; i -= 1) {
        if (snapshots[i].t <= windowStart) {
          ref = snapshots[i];
          break;
        }
      }
      const dtSec = Math.max(0.05, (elapsedMs - ref.t) / 1000);
      const instantMbps = Math.max(0, ((totalBytes - ref.bytes) * 8) / (dtSec * 1e6));

      const isWarmup = elapsedMs < warmupMs;
      let avgMbps = instantMbps;
      if (!isWarmup) {
        const measuredSec = Math.max(0.1, (elapsedMs - warmupMs) / 1000);
        avgMbps = (postWarmupBytes * 8) / (measuredSec * 1e6);
        peakMbps = Math.max(peakMbps, instantMbps);
      }

      series.push({
        t: elapsedMs / 1000,
        mbps: instantMbps,
        isWarmup,
      });

      onProgress?.({
        currentMbps: instantMbps,
        avgMbps,
        peakMbps,
        progress: Math.min(1, elapsedMs / durationMs),
        elapsedSec: elapsedMs / 1000,
        isWarmup,
        bytesTransferred: totalBytes,
        series: [...series],
      });

      if (elapsedMs >= durationMs || (firstError && totalBytes === 0)) {
        clearInterval(interval);
        abortAll();
        resolve();
      }
    }, 100);
  });

  try {
    await sampler;
    await Promise.allSettled(workers);
  } finally {
    abortAll();
    signal?.removeEventListener('abort', onOuterAbort);
  }

  if (signal?.aborted) {
    throw new DOMException('Test cancelled', 'AbortError');
  }
  if (firstError && postWarmupBytes === 0) {
    throw firstError;
  }

  const finalElapsedMs = performance.now() - startTime;
  const measuredSec = Math.max(0.25, (finalElapsedMs - warmupMs) / 1000);
  const finalMbps = (postWarmupBytes * 8) / (measuredSec * 1e6);

  return {
    mbps: finalMbps,
    peakMbps: Math.max(peakMbps, finalMbps),
    bytesTransferred: totalBytes,
    series,
  };
}

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Test cancelled', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
