// Shared server profiles, ISP auto-detection, and connection security details
// used across the ServerSecurityStrip and the Share Result Info Card.

export const ISP_SERVERS = [
  { id: 'auto', label: 'Auto (Nearest Edge)', short: 'Auto Edge' },
  { id: 'jio', label: 'Reliance Jio — Mumbai / Ahmedabad', short: 'Reliance Jio' },
  { id: 'airtel', label: 'Bharti Airtel — Mumbai / Delhi', short: 'Bharti Airtel' },
  { id: 'vi', label: 'Vodafone Idea (Vi) — Pune', short: 'Vodafone Idea (Vi)' },
  { id: 'act', label: 'ACT Fibernet — Bengaluru / Hyderabad', short: 'ACT Fibernet' },
  { id: 'bsnl', label: 'BSNL Broadband — New Delhi', short: 'BSNL Broadband' },
  { id: 'cloudflare', label: 'Cloudflare CDN — Global', short: 'Cloudflare CDN' },
];

export function getServerById(id) {
  return ISP_SERVERS.find((s) => s.id === id) || ISP_SERVERS[0];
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

// Optional lightweight ISP & City auto-detection with safe offline/adblock fallback.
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
      return { ok: false, isp: null, city: null, country: null, display: 'Unavailable offline' };
    }
    const data = await res.json();
    const rawOrg = typeof data?.org === 'string' ? data.org.trim() : '';
    // Strip leading ASN code (e.g., "AS55836 Reliance Jio Infocomm" -> "Reliance Jio Infocomm")
    const cleanIsp = rawOrg.replace(/^AS\d+\s+/i, '').trim() || data?.asn || null;
    const city = typeof data?.city === 'string' ? data.city.trim() : null;
    const country =
      typeof data?.country_name === 'string' && data.country_name.trim()
        ? data.country_name.trim()
        : typeof data?.country === 'string' && data.country.trim()
        ? data.country.trim()
        : null;

    if (!cleanIsp && !city) {
      return { ok: false, isp: null, city: null, country: null, display: 'Unavailable offline' };
    }

    const display = cleanIsp && city ? `${cleanIsp} · ${city}` : cleanIsp || city;
    return { ok: true, isp: cleanIsp, city, country, display };
  } catch {
    return { ok: false, isp: null, city: null, country: null, display: 'Unavailable offline' };
  } finally {
    clearTimeout(timer);
  }
}
