// Shared server catalog, regional auto-selection, ISP detection, and security info
// used across the header selector, ServerSecurityStrip, HistoryPanel, and Share Info Card.

export const SERVER_GROUPS = [
  {
    id: 'edge',
    label: 'Local & Global Edge Servers',
    servers: [
      { id: 'local', label: 'Local Server (Express)', short: 'Local Express', region: 'localhost / LAN' },
      { id: 'cloudflare', label: 'Cloudflare CDN — Global Edge', short: 'Cloudflare CDN', region: 'Global Edge' },
      { id: 'fastly', label: 'Fastly Edge — Nearest PoP', short: 'Fastly Edge', region: 'Nearest PoP' },
      { id: 'gcp-mumbai', label: 'Google Cloud CDN — Mumbai', short: 'GCP Mumbai', region: 'Mumbai, IN' },
    ],
  },
  {
    id: 'isp',
    label: 'Company-Owned ISP Servers (India)',
    servers: [
      { id: 'jio-ahmedabad', label: 'Reliance Jio — Ahmedabad', short: 'Jio Ahmedabad', region: 'Gujarat, IN' },
      { id: 'jio-mumbai', label: 'Reliance Jio — Mumbai', short: 'Jio Mumbai', region: 'Mumbai, IN' },
      { id: 'airtel-mumbai', label: 'Bharti Airtel — Mumbai', short: 'Airtel Mumbai', region: 'Maharashtra, IN' },
      { id: 'airtel-delhi', label: 'Bharti Airtel — New Delhi', short: 'Airtel Delhi', region: 'Delhi NCR, IN' },
      { id: 'vi-pune', label: 'Vodafone Idea (Vi) — Pune', short: 'Vi Pune', region: 'Pune, IN' },
      { id: 'act-bengaluru', label: 'ACT Fibernet — Bengaluru', short: 'ACT Bengaluru', region: 'Karnataka, IN' },
      { id: 'act-hyderabad', label: 'ACT Fibernet — Hyderabad', short: 'ACT Hyderabad', region: 'Telangana, IN' },
      { id: 'bsnl-delhi', label: 'BSNL Broadband — New Delhi', short: 'BSNL Delhi', region: 'New Delhi, IN' },
      { id: 'tata-mumbai', label: 'Tata Play Fiber — Mumbai', short: 'Tata Play Mumbai', region: 'Mumbai, IN' },
    ],
  },
];

export const ISP_SERVERS = SERVER_GROUPS.flatMap((g) => g.servers);

export function formatServerWithMode(label, mode) {
  if (!label) return 'Cloudflare CDN — Global Edge (Auto)';
  const tag = mode === 'manual' ? 'Manual' : 'Auto';
  return `${label} (${tag})`;
}

export function getServerById(id) {
  return ISP_SERVERS.find((s) => s.id === id) || ISP_SERVERS[0];
}

// Pick the closest / best regional server based on detected city, state/region, and ISP.
export function pickBestServerForRegion({ city, region, isp } = {}) {
  const hay = `${city || ''} ${region || ''}`.toLowerCase();
  const ispLower = (isp || '').toLowerCase();

  if (/(gujarat|ahmedabad|surat|vadodara|rajkot|junagadh|gandhinagar)/.test(hay)) {
    return getServerById('jio-ahmedabad');
  }
  if (/(pune)/.test(hay)) {
    return getServerById('vi-pune');
  }
  if (/(maharashtra|mumbai|thane|navi mumbai|nagpur|nashik)/.test(hay)) {
    if (ispLower.includes('tata')) return getServerById('tata-mumbai');
    return ispLower.includes('jio')
      ? getServerById('jio-mumbai')
      : getServerById('airtel-mumbai');
  }
  if (/(delhi|new delhi|ncr|noida|gurugram|gurgaon|ghaziabad|faridabad|haryana)/.test(hay)) {
    return ispLower.includes('bsnl')
      ? getServerById('bsnl-delhi')
      : getServerById('airtel-delhi');
  }
  if (/(telangana|hyderabad|secunderabad|warangal)/.test(hay)) {
    return getServerById('act-hyderabad');
  }
  if (/(karnataka|bengaluru|bangalore|mysuru|mysore)/.test(hay)) {
    return getServerById('act-bengaluru');
  }
  return getServerById('cloudflare');
}

export function resolveActiveServer(selectedServerId, ispInfo) {
  if (!selectedServerId || selectedServerId === 'auto') {
    const picked = pickBestServerForRegion(ispInfo || {});
    return { server: picked, isAutoSelected: true };
  }
  return { server: getServerById(selectedServerId), isAutoSelected: false };
}

export function getDisplayHost() {
  if (typeof window === 'undefined') return 'Quantum Internet Speed Test';
  const rawHost = window.location.host || '';
  if (!rawHost || /localhost|127\.0\.0\.1/i.test(rawHost)) {
    return 'Quantum Internet Speed Test';
  }
  return rawHost;
}

export function getDisplayShareUrl() {
  if (typeof window === 'undefined') return 'Quantum Internet Speed Test';
  const rawHost = window.location.host || '';
  if (!rawHost || /localhost|127\.0\.0\.1/i.test(rawHost)) {
    return 'Quantum Internet Speed Test';
  }
  return window.location.href;
}

export function getSecurityInfo() {
  const isBrowser = typeof window !== 'undefined';
  const isHttps = isBrowser ? window.location.protocol === 'https:' : true;

  return {
    isHttps,
    securityShort: isHttps ? 'Secure (HTTPS)' : 'Not Secure (HTTP)',
    securityBadge: isHttps ? 'Secure (HTTPS • Encrypted)' : 'Not Secure (HTTP)',
    securityStatus: isHttps
      ? 'Encrypted TLS/SSL Connection'
      : 'Unencrypted — Avoid sensitive data',
  };
}

// Optional lightweight ISP, City, State/Region & Country auto-detection with safe offline fallback.
export async function detectUserIsp(timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch('https://ipapi.co/json/', {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        ok: false,
        isp: null,
        city: null,
        region: null,
        country: null,
        display: 'Unavailable offline',
      };
    }
    const data = await res.json();
    const rawOrg = typeof data?.org === 'string' ? data.org.trim() : '';
    const cleanIsp = rawOrg.replace(/^AS\d+\s+/i, '').trim() || data?.asn || null;
    const city = typeof data?.city === 'string' ? data.city.trim() : null;
    const region = typeof data?.region === 'string' ? data.region.trim() : null;
    const country =
      typeof data?.country_name === 'string' && data.country_name.trim()
        ? data.country_name.trim()
        : typeof data?.country === 'string' && data.country.trim()
        ? data.country.trim()
        : null;

    if (!cleanIsp && !city && !region) {
      return {
        ok: false,
        isp: null,
        city: null,
        region: null,
        country: null,
        display: 'Unavailable offline',
      };
    }

    const display = cleanIsp && city ? `${cleanIsp} · ${city}` : cleanIsp || city || region;
    return { ok: true, isp: cleanIsp, city, region, country, display };
  } catch {
    return {
      ok: false,
      isp: null,
      city: null,
      region: null,
      country: null,
      display: 'Unavailable offline',
    };
  } finally {
    clearTimeout(timer);
  }
}
