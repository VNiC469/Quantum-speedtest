import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Gamepad2,
  Globe2,
  Instagram,
  MessageCircle,
  Share2,
  Sparkles,
  Tv,
  Video,
  X,
} from 'lucide-react';
import { computeQualityBreakdown } from '../utils/qualityScore';
import { getSecurityInfo, getServerById } from '../utils/connectionInfo';
import { formatMs, formatSpeed } from '../utils/format';
import { COOL_GRADIENTS } from '../utils/themes';

const FACTOR_ICONS = {
  browsing: Globe2,
  gaming: Gamepad2,
  streaming: Tv,
  'video-calling': Video,
};

function XLogo({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function buildShareText({
  downloadMbps,
  uploadMbps,
  pingMs,
  jitterMs,
  unit,
  items,
  url,
  serverName = 'Auto (Nearest Edge)',
  securityLabel = 'Secure (HTTPS)',
}) {
  const divider = '━━━━━━━━━━━━━━━━━━━━';
  const factorLines = items
    .map((item) => `• ${item.title}: ${item.tier.label} — ${item.smoothly}`)
    .join('\n');

  const lines = [
    divider,
    '⚡ Quantum — Internet Speed Test',
  ];

  if (url) {
    lines.push(`🌐 ${url}`);
  }

  lines.push(
    divider,
    '📊 SPEEDS',
    `• Download: ${formatSpeed(downloadMbps, unit)} ${unit}`,
    `• Upload: ${formatSpeed(uploadMbps, unit)} ${unit}`,
    `• Ping: ${formatMs(pingMs)} ms`,
    `• Jitter: ${formatMs(jitterMs)} ms`,
    `• Server: ${serverName}`,
    `• Security: ${securityLabel}`,
    divider,
    'CONNECTION QUALITY',
    factorLines,
    divider
  );

  return lines.join('\n');
}

async function copyTextToClipboard(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

export default function QualityBreakdown({
  downloadMbps,
  uploadMbps,
  pingMs,
  jitterMs,
  unit = 'Mbps',
  theme = COOL_GRADIENTS[0],
  selectedServerId = 'auto',
}) {
  const [shareOpen, setShareOpen] = useState(false);
  const [copiedInline, setCopiedInline] = useState(false);
  const [toast, setToast] = useState(null); // string | null
  const copiedTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  const items = useMemo(
    () => computeQualityBreakdown({ downloadMbps, uploadMbps, pingMs, jitterMs }),
    [downloadMbps, uploadMbps, pingMs, jitterMs]
  );

  const securityInfo = useMemo(() => getSecurityInfo(), []);
  const selectedServer = useMemo(() => getServerById(selectedServerId), [selectedServerId]);

  const shareText = useMemo(
    () =>
      buildShareText({
        downloadMbps,
        uploadMbps,
        pingMs,
        jitterMs,
        unit,
        items,
        url: typeof window !== 'undefined' ? window.location.href : '',
        serverName: selectedServer.label,
        securityLabel: securityInfo.securityShort,
      }),
    [downloadMbps, uploadMbps, pingMs, jitterMs, unit, items, selectedServer, securityInfo]
  );

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!shareOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setShareOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [shareOpen]);

  const showToast = (message, duration = 2600) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = setTimeout(() => setToast(null), duration);
  };

  const handleCopy = async (customToast = 'Result copied to clipboard!') => {
    const ok = await copyTextToClipboard(shareText);
    if (ok) {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      setCopiedInline(true);
      copiedTimerRef.current = setTimeout(() => setCopiedInline(false), 2000);
      showToast(customToast);
    }
    return ok;
  };

  const handleInstagramShare = async () => {
    // Prefer native share sheet on touch/mobile browsers so users can pick Instagram Stories directly
    const isLikelyMobile =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

    if (isLikelyMobile && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Quantum Speed Test Result',
          text: shareText,
        });
        showToast('Result shared!');
        setShareOpen(false);
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
        // Fall through to copy + open Instagram
      }
    }

    await handleCopy('Result copied! Paste it into your Instagram Story or post.');
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="glass-panel relative w-full rounded-2xl p-4 sm:p-5"
        aria-label="Connection Quality Breakdown"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-7 w-7 items-center justify-center rounded-lg border"
              style={{
                background: `linear-gradient(135deg, ${theme.fillPrimary}, ${theme.fillSecondary})`,
                borderColor: `${theme.primary}45`,
              }}
            >
              <Sparkles className="h-3.5 w-3.5 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Connection Quality Breakdown</h2>
              <p className="text-[11px] text-slate-400">
                Real-world experience ratings based on Download, Upload, Ping &amp; Jitter
              </p>
            </div>
          </div>

          {/* Right group: 5-tier legend + Copy & Share buttons */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="hidden lg:flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
              <span className="text-rose-400">Very Poor</span>
              <span>•</span>
              <span className="text-orange-400">Poor</span>
              <span>•</span>
              <span className="text-amber-400">Average</span>
              <span>•</span>
              <span className="text-cyan-400">Good</span>
              <span>•</span>
              <span className="text-emerald-400">Great</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy()}
                aria-label="Copy formatted speed test result"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-all whitespace-nowrap ${
                  copiedInline
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700/80 bg-slate-900/75 text-slate-200 hover:border-slate-500/80 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                {copiedInline ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Result</span>
                  </>
                )}
              </button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setShareOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={shareOpen}
                aria-label="Open share result menu"
                style={{
                  background: `linear-gradient(135deg, ${theme.fillPrimary}, ${theme.fillSecondary})`,
                  borderColor: `${theme.primary}66`,
                  boxShadow: `0 0 18px ${theme.glowPrimary}`,
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition-all hover:brightness-110 whitespace-nowrap"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share Result</span>
              </motion.button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {items.map((item, idx) => {
            const Icon = FACTOR_ICONS[item.id] || Globe2;
            const { tier } = item;

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.05 }}
                className={`rounded-xl border ${tier.border} bg-slate-900/55 p-3.5 flex flex-col gap-3`}
              >
                {/* Header: Icon, factor name, color-coded tier badge */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800/90 border border-slate-700/60">
                      <Icon className={`h-3.5 w-3.5 ${tier.text}`} />
                    </div>
                    <span className="text-xs font-semibold text-slate-100 truncate">
                      {item.title}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${tier.badge}`}
                  >
                    {tier.label}
                  </span>
                </div>

                {/* Segmented 5-bar indicator */}
                <div
                  className="grid grid-cols-5 gap-1.5"
                  role="meter"
                  aria-label={`${item.title} quality: ${tier.label} (${tier.score} of 5)`}
                  aria-valuemin={1}
                  aria-valuemax={5}
                  aria-valuenow={tier.score}
                >
                  {[1, 2, 3, 4, 5].map((segment) => {
                    const filled = segment <= tier.score;
                    return (
                      <span
                        key={segment}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          filled ? tier.bar : 'bg-slate-800/95'
                        }`}
                      />
                    );
                  })}
                </div>

                {/* Runs Smoothly & May Buffer / Lag rows */}
                <div className="space-y-2.5 pt-0.5 text-[11px] leading-snug border-t border-slate-800/75">
                  <div className="flex items-start gap-2 pt-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400 mt-0.5" />
                    <div className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-400/90 mb-0.5">
                        Runs Smoothly
                      </span>
                      <span className="text-slate-300">{item.smoothly}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400 mt-0.5" />
                    <div className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-400/90 mb-0.5">
                        May Buffer / Lag
                      </span>
                      <span className="text-slate-400">{item.mayLag}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.section>

      {/* Dark-mode glassmorphic Share Result modal (anchored to viewport) */}
      <AnimatePresence>
        {shareOpen && (
          <motion.div
            key="share-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setShareOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          >
            <motion.div
              key="share-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="share-modal-title"
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              style={{
                borderColor: `${theme.primary}45`,
                boxShadow: `0 24px 60px rgba(0,0,0,0.6), 0 0 36px ${theme.glowSecondary}`,
              }}
              className="glass-panel relative w-full max-w-md rounded-2xl border overflow-hidden"
            >
              {/* Modal top gradient accent bar */}
              <div
                aria-hidden="true"
                className="h-[2px] w-full"
                style={{
                  background: `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})`,
                }}
              />

              {/* Header */}
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800/80">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-lg border"
                    style={{
                      background: `linear-gradient(135deg, ${theme.fillPrimary}, ${theme.fillSecondary})`,
                      borderColor: `${theme.primary}50`,
                    }}
                  >
                    <Share2 className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <h3 id="share-modal-title" className="text-sm font-semibold text-white">
                      Share Your Speed Test
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {formatSpeed(downloadMbps, unit)} {unit} down · {formatSpeed(uploadMbps, unit)} {unit} up · {formatMs(pingMs)} ms ping
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShareOpen(false)}
                  aria-label="Close share menu"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-800/60 text-slate-300 transition hover:bg-slate-700 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Social Share Action Buttons */}
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                  {/* WhatsApp */}
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3.5 py-3 text-xs font-semibold text-emerald-200 transition hover:border-emerald-400/60 hover:bg-emerald-500/20"
                  >
                    <span className="flex items-center gap-2">
                      <MessageCircle className="h-4 w-4 text-emerald-400" />
                      <span>WhatsApp</span>
                    </span>
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>

                  {/* X (Twitter) */}
                  <a
                    href={twitterUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-600/60 bg-slate-800/70 px-3.5 py-3 text-xs font-semibold text-slate-100 transition hover:border-slate-400/70 hover:bg-slate-700/80"
                  >
                    <span className="flex items-center gap-2">
                      <XLogo className="h-3.5 w-3.5 text-white" />
                      <span>X (Twitter)</span>
                    </span>
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>

                  {/* Instagram */}
                  <button
                    type="button"
                    onClick={handleInstagramShare}
                    className="flex items-center justify-between gap-2 rounded-xl border border-pink-500/35 bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-amber-500/12 px-3.5 py-3 text-xs font-semibold text-pink-200 transition hover:border-pink-400/60 hover:brightness-110"
                  >
                    <span className="flex items-center gap-2">
                      <Instagram className="h-4 w-4 text-pink-400" />
                      <span>Instagram</span>
                    </span>
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </button>

                  {/* Copy Result */}
                  <button
                    type="button"
                    onClick={() => handleCopy()}
                    style={
                      copiedInline
                        ? undefined
                        : {
                            background: `linear-gradient(135deg, ${theme.fillPrimary}, ${theme.fillSecondary})`,
                            borderColor: `${theme.primary}55`,
                          }
                    }
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-xs font-semibold transition ${
                      copiedInline
                        ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200'
                        : 'text-white hover:brightness-110'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {copiedInline ? (
                        <Check className="h-4 w-4 text-emerald-300" />
                      ) : (
                        <Copy className="h-4 w-4 text-white" />
                      )}
                      <span>{copiedInline ? 'Copied!' : 'Copy Result'}</span>
                    </span>
                  </button>
                </div>

                {/* Live formatted text preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10.5px] font-medium text-slate-400">
                    <span>Message preview</span>
                    <span className="font-mono text-slate-500">{unit}</span>
                  </div>
                  <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-slate-800/90 bg-slate-950/75 p-3 font-mono text-[10.5px] leading-relaxed text-slate-300">
                    {shareText}
                  </pre>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Viewport-anchored toast confirmation */}
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-[#0B0F19]/95 px-4 py-2.5 text-xs font-semibold text-emerald-200 shadow-[0_0_24px_rgba(16,185,129,0.25)] backdrop-blur-md"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
