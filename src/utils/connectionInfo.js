// Shared server & connection security details used by both the status strip and Share Result text.
export function getConnectionInfo() {
  const isBrowser = typeof window !== 'undefined';
  const isHttps = isBrowser ? window.location.protocol === 'https:' : true;
  const hostLabel = isBrowser ? window.location.host : 'speed.cloudflare.com';

  return {
    serverName: 'Public CDN (Cloudflare)',
    serverNode: 'Auto-Nearest Edge',
    serverEndpoint: 'speed.cloudflare.com',
    hostLabel,
    isHttps,
    securityLabel: isHttps ? 'Secure (HTTPS)' : 'Not Secure (HTTP)',
    securityStatus: isHttps
      ? 'Encrypted TLS/SSL Connection'
      : 'Unencrypted — Avoid sensitive data',
  };
}
