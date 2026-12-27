import React, { forwardRef, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { formatMs, formatSpeed } from '../utils/format';

function getOverallScore(items) {
  if (!items || !items.length) return { pct: 0, label: 'Average', color: '#fbbf24' };
  const total = items.reduce((sum, item) => sum + (item.tier?.score || 1), 0);
  const pct = Math.round((total / (items.length * 5)) * 100);
  if (pct >= 88) return { pct, label: 'Great', color: '#34d399' };
  if (pct >= 70) return { pct, label: 'Good', color: '#22d3ee' };
  if (pct >= 50) return { pct, label: 'Average', color: '#fbbf24' };
  if (pct >= 30) return { pct, label: 'Poor', color: '#fb923c' };
  return { pct, label: 'Very Poor', color: '#fb7185' };
}

const TIER_DOT_COLORS = {
  1: '#fb7185',
  2: '#fb923c',
  3: '#fbbf24',
  4: '#22d3ee',
  5: '#34d399',
};

const TIER_BORDER_COLORS = {
  1: 'rgba(251, 113, 133, 0.4)',
  2: 'rgba(251, 146, 60, 0.4)',
  3: 'rgba(251, 191, 36, 0.4)',
  4: 'rgba(34, 211, 238, 0.42)',
  5: 'rgba(52, 211, 153, 0.45)',
};

const QuantumShareCard = forwardRef(function QuantumShareCard(
  {
    id,
    downloadMbps,
    uploadMbps,
    pingMs,
    jitterMs,
    unit = 'Mbps',
    items = [],
    serverLabel = 'Auto (Nearest Edge)',
    ispInfo = null,
    isHttps = true,
    securityShort = 'Secure (HTTPS)',
    host = 'quantum-speedtest.vercel.app',
    url = 'https://quantum-speedtest.vercel.app/',
  },
  ref
) {
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url || `https://${host}`, {
      width: 144,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0B1221',
        light: '#FFFFFF',
      },
    })
      .then((dataUrl) => {
        if (!cancelled) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [url, host]);

  const overall = useMemo(() => getOverallScore(items), [items]);

  const metaLine = useMemo(() => {
    const locationParts = [ispInfo?.city, ispInfo?.country].filter(Boolean);
    const location = locationParts.length ? locationParts.join(', ') : 'Global Edge';
    const dateStr = new Date().toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });
    return `${location} • ${securityShort} • ${dateStr}`;
  }, [ispInfo, securityShort]);

  const displayServer =
    serverLabel === 'Auto (Nearest Edge)' && ispInfo?.isp
      ? `${ispInfo.isp}${ispInfo.city ? ` — ${ispInfo.city}` : ''}`
      : serverLabel;

  return (
    <div
      ref={ref}
      id={id}
      style={{
        width: '600px',
        padding: '1.5px',
        borderRadius: '24px',
        background: 'linear-gradient(135deg, #22d3ee 0%, #6366f1 52%, #a855f7 100%)',
        boxShadow: '0 0 36px rgba(34, 211, 238, 0.22), 0 0 42px rgba(168, 85, 247, 0.18)',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: '22.5px',
          backgroundColor: '#0B1221',
          backgroundImage:
            'radial-gradient(circle at 18% 22%, rgba(34, 211, 238, 0.16), transparent 44%), radial-gradient(circle at 84% 26%, rgba(168, 85, 247, 0.16), transparent 46%), linear-gradient(to right, rgba(148, 163, 184, 0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.055) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 100%, 30px 30px, 30px 30px',
          padding: '26px 28px 24px',
          color: '#f8fafc',
        }}
      >
        {/* Header Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Glowing speedometer icon */}
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, rgba(34,211,238,0.22), rgba(168,85,247,0.24))',
                border: '1px solid rgba(34, 211, 238, 0.5)',
                boxShadow: '0 0 18px rgba(34, 211, 238, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 14l4-4"
                  stroke="#67e8f9"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M4.93 17.5A9 9 0 1 1 19.07 17.5"
                  stroke="url(#qCardLogoGrad)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="12" cy="14" r="1.5" fill="#e9d5ff" />
                <defs>
                  <linearGradient id="qCardLogoGrad" x1="3" y1="18" x2="21" y2="6" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#22d3ee" />
                    <stop offset="100%" stopColor="#c084fc" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            {/* Crisp inline SVG gradient wordmark (renders identically in html2canvas!) */}
            <svg width="142" height="28" viewBox="0 0 142 28" aria-label="QUANTUM">
              <defs>
                <linearGradient id="qCardWordmarkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#67e8f9" />
                  <stop offset="52%" stopColor="#818cf8" />
                  <stop offset="100%" stopColor="#c084fc" />
                </linearGradient>
              </defs>
              <text
                x="0"
                y="21"
                fill="url(#qCardWordmarkGrad)"
                fontFamily="Inter, system-ui, sans-serif"
                fontSize="22"
                fontWeight="800"
                letterSpacing="3.2"
              >
                QUANTUM
              </text>
            </svg>
          </div>

          <div
            style={{
              fontFamily: 'JetBrains Mono, ui-monospace, monospace',
              fontSize: '11.5px',
              color: '#94a3b8',
              background: 'rgba(15, 23, 42, 0.78)',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              borderRadius: '9999px',
              padding: '4px 11px',
            }}
          >
            {host}
          </div>
        </div>

        {/* Subheader / Meta Line */}
        <div
          style={{
            fontSize: '11.5px',
            color: '#94a3b8',
            marginBottom: '22px',
            letterSpacing: '0.01em',
          }}
        >
          {metaLine}
        </div>

        {/* Hero Speeds Section */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '20px',
            gap: '8px',
          }}
        >
          {/* Download */}
          <div style={{ flex: '1 1 0%', textAlign: 'left' }}>
            <div
              style={{
                fontFamily: 'JetBrains Mono, ui-monospace, monospace',
                fontSize: '46px',
                fontWeight: 800,
                lineHeight: 1,
                color: '#ecfeff',
                textShadow: '0 0 22px rgba(34, 211, 238, 0.6), 0 0 8px rgba(34, 211, 238, 0.4)',
                letterSpacing: '-0.02em',
              }}
            >
              {formatSpeed(downloadMbps, unit)}
            </div>
            <div
              style={{
                marginTop: '6px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span
                style={{
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: '#22d3ee',
                  letterSpacing: '0.1em',
                }}
              >
                ↓ DOWNLOAD
              </span>
              <span
                style={{
                  fontFamily: 'JetBrains Mono, ui-monospace, monospace',
                  fontSize: '11.5px',
                  color: '#67e8f9',
                  opacity: 0.85,
                }}
              >
                {unit}
              </span>
            </div>
          </div>

          {/* Center Glowing Curved S-Curve Arrow Graphic + Segmented Ticks */}
          <div style={{ width: '132px', flexShrink: 0, display: 'flex', justifyContent: 'center' }}>
            <svg width="132" height="72" viewBox="0 0 132 72" fill="none">
              <defs>
                <linearGradient id="qSCurveGrad" x1="8" y1="54" x2="124" y2="18" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#22d3ee" />
                  <stop offset="50%" stopColor="#818cf8" />
                  <stop offset="100%" stopColor="#c084fc" />
                </linearGradient>
              </defs>

              {/* Left segmented ticks */}
              <rect x="6" y="42" width="5" height="3" rx="1.5" fill="#22d3ee" fillOpacity="0.45" />
              <rect x="6" y="48" width="8" height="3" rx="1.5" fill="#22d3ee" fillOpacity="0.7" />
              <rect x="6" y="54" width="11" height="3" rx="1.5" fill="#22d3ee" fillOpacity="0.9" />

              {/* Right segmented ticks */}
              <rect x="115" y="15" width="11" height="3" rx="1.5" fill="#c084fc" fillOpacity="0.9" />
              <rect x="118" y="21" width="8" height="3" rx="1.5" fill="#c084fc" fillOpacity="0.7" />
              <rect x="121" y="27" width="5" height="3" rx="1.5" fill="#c084fc" fillOpacity="0.45" />

              {/* Glow underlay */}
              <path
                d="M 16 54 C 52 54, 62 18, 112 18"
                stroke="url(#qSCurveGrad)"
                strokeWidth="7"
                strokeOpacity="0.22"
                strokeLinecap="round"
              />
              {/* Main S-curve */}
              <path
                d="M 16 54 C 52 54, 62 18, 112 18"
                stroke="url(#qSCurveGrad)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              {/* Arrow head */}
              <path
                d="M 105 11 L 114 18 L 105 25"
                stroke="#d8b4fe"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Subtle dashed companion curve */}
              <path
                d="M 24 62 C 62 62, 74 28, 116 28"
                stroke="url(#qSCurveGrad)"
                strokeWidth="1.2"
                strokeOpacity="0.35"
                strokeDasharray="3 5"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Upload */}
          <div style={{ flex: '1 1 0%', textAlign: 'right' }}>
            <div
              style={{
                fontFamily: 'JetBrains Mono, ui-monospace, monospace',
                fontSize: '46px',
                fontWeight: 800,
                lineHeight: 1,
                color: '#faf5ff',
                textShadow: '0 0 22px rgba(192, 132, 252, 0.6), 0 0 8px rgba(168, 85, 247, 0.4)',
                letterSpacing: '-0.02em',
              }}
            >
              {formatSpeed(uploadMbps, unit)}
            </div>
            <div
              style={{
                marginTop: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: '8px',
              }}
            >
              <span
                style={{
                  fontFamily: 'JetBrains Mono, ui-monospace, monospace',
                  fontSize: '11.5px',
                  color: '#d8b4fe',
                  opacity: 0.85,
                }}
              >
                {unit}
              </span>
              <span
                style={{
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: '#c084fc',
                  letterSpacing: '0.1em',
                }}
              >
                ↑ UPLOAD
              </span>
            </div>
          </div>
        </div>

        {/* Latency Row (2 Glassmorphic Pills) */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
          {/* Ping Pill */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              borderRadius: '14px',
              background: 'rgba(15, 23, 42, 0.78)',
              border: '1px solid rgba(34, 211, 238, 0.28)',
            }}
          >
            <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#e2e8f0' }}>
              <span style={{ color: '#22d3ee', marginRight: '6px' }}>⇄</span>
              Ping:{' '}
              <span style={{ fontFamily: 'JetBrains Mono, ui-monospace, monospace', color: '#67e8f9', fontWeight: 700 }}>
                {formatMs(pingMs)} ms
              </span>
            </div>
            {/* Cyan mini-waveform SVG */}
            <svg width="46" height="18" viewBox="0 0 46 18" fill="none">
              <path
                d="M1 12 L8 12 L12 6 L16 14 L21 3 L26 13 L31 8 L36 11 L45 11"
                stroke="#22d3ee"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* Jitter Pill */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              borderRadius: '14px',
              background: 'rgba(15, 23, 42, 0.78)',
              border: '1px solid rgba(192, 132, 252, 0.28)',
            }}
          >
            <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#e2e8f0' }}>
              <span style={{ color: '#c084fc', marginRight: '6px' }}>↗</span>
              Jitter:{' '}
              <span style={{ fontFamily: 'JetBrains Mono, ui-monospace, monospace', color: '#e9d5ff', fontWeight: 700 }}>
                {formatMs(jitterMs)} ms
              </span>
            </div>
            {/* Purple mini-waveform SVG */}
            <svg width="46" height="18" viewBox="0 0 46 18" fill="none">
              <path
                d="M1 10 L7 7 L13 13 L19 4 L25 14 L31 6 L37 11 L45 9"
                stroke="#c084fc"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {/* Server Information Row (Full-width Glassmorphic Pill) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '10px 14px',
            borderRadius: '14px',
            background: 'rgba(15, 23, 42, 0.72)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            marginBottom: '18px',
          }}
        >
          <div
            id="cardServerVal"
            style={{
              fontSize: '11.5px',
              fontWeight: 600,
              color: '#e2e8f0',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            <span style={{ marginRight: '6px' }}>🖥️</span>
            <span style={{ color: '#94a3b8' }}>Server:</span> {serverLabel}
          </div>
          <div
            style={{
              flexShrink: 0,
              fontSize: '11px',
              fontWeight: 700,
              padding: '3px 10px',
              borderRadius: '9999px',
              color: isHttps ? '#6ee7b7' : '#fcd34d',
              background: isHttps ? 'rgba(16, 185, 129, 0.14)' : 'rgba(245, 158, 11, 0.14)',
              border: isHttps ? '1px solid rgba(52, 211, 153, 0.4)' : '1px solid rgba(251, 191, 36, 0.4)',
            }}
          >
            {isHttps ? '🔒 Secure (HTTPS)' : '⚠️ Not Secure (HTTP)'}
          </div>
        </div>

        {/* Quality Factors Section */}
        <div style={{ marginBottom: '20px' }}>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '0.16em',
              color: '#64748b',
              marginBottom: '9px',
            }}
          >
            QUALITY FACTORS
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {items.map((item) => {
              const score = item.tier?.score || 3;
              return (
                <div
                  key={item.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 11px',
                    borderRadius: '9999px',
                    background: 'rgba(15, 23, 42, 0.85)',
                    border: `1px solid ${TIER_BORDER_COLORS[score] || 'rgba(148,163,184,0.3)'}`,
                    fontSize: '11px',
                    fontWeight: 600,
                    color: '#e2e8f0',
                  }}
                >
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '9999px',
                      backgroundColor: TIER_DOT_COLORS[score] || '#fbbf24',
                    }}
                  />
                  <span>{item.title}:</span>
                  <span style={{ color: TIER_DOT_COLORS[score] || '#fbbf24' }}>
                    {item.tier?.label}
                  </span>
                </div>
              );
            })}

            {/* Overall Quality Score Pill */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 12px',
                borderRadius: '9999px',
                background: 'linear-gradient(135deg, rgba(34,211,238,0.14), rgba(168,85,247,0.16))',
                border: '1px solid rgba(129, 140, 248, 0.45)',
                fontSize: '11px',
                fontWeight: 700,
                color: '#ffffff',
              }}
            >
              <span>Quality Score:</span>
              <span style={{ fontFamily: 'JetBrains Mono, ui-monospace, monospace', color: overall.color }}>
                {overall.pct}% ({overall.label})
              </span>
            </div>
          </div>
        </div>

        {/* Footer Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '14px',
            borderTop: '1px solid rgba(148, 163, 184, 0.14)',
          }}
        >
          <div>
            <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#cbd5e1' }}>
              Tested on <span style={{ color: '#67e8f9' }}>{host}</span> • Share your speed
            </div>
            <div style={{ fontSize: '10px', color: '#64748b', marginTop: '2px' }}>
              Scan QR code to test your own connection
            </div>
          </div>

          <div
            style={{
              width: '60px',
              height: '60px',
              padding: '4px',
              borderRadius: '10px',
              backgroundColor: '#ffffff',
              boxShadow: '0 0 18px rgba(34, 211, 238, 0.22)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR code to Quantum speed test"
                style={{ width: '52px', height: '52px', display: 'block' }}
              />
            ) : (
              <div style={{ width: '52px', height: '52px', background: '#e2e8f0', borderRadius: '4px' }} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

export default QuantumShareCard;
