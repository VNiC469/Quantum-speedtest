import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import html2canvas from 'html2canvas';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Gamepad2,
  Globe2,
  Instagram,
  Link2,
  MessageCircle,
  RotateCcw,
  Server,
  Share2,
  Sparkles,
  Tv,
  Video,
  X,
} from 'lucide-react';
import QuantumShareCard from './QuantumShareCard';
import { computeQualityBreakdown } from '../utils/qualityScore';
import {
  getDisplayHost,
  getDisplayShareUrl,
  getSecurityInfo,
} from '../utils/connectionInfo';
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

  const lines = [divider, '⚡ Quantum — Internet Speed Test'];
  if (url) lines.push(`🌐 ${url}`);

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

function triggerPngDownload(blob, filename = 'quantum-speedtest-result.png') {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function QualityBreakdown({
  downloadMbps,
  uploadMbps,
  pingMs,
  jitterMs,
  unit = 'Mbps',
  theme = COOL_GRADIENTS[0],
  activeServerLabel = 'Cloudflare CDN — Global Edge',
  ispInfo = null,
  shareOpen: controlledShareOpen,
  onShareOpenChange,
  onTestAgain,
  onChangeServer,
}) {
  const [internalShareOpen, setInternalShareOpen] = useState(false);
  const shareOpen =
    controlledShareOpen !== undefined ? controlledShareOpen : internalShareOpen;
  const setShareOpen = (next) => {
    if (onShareOpenChange) onShareOpenChange(next);
    else setInternalShareOpen(next);
  };
  const [exporting, setExporting] = useState(false);
  const [copiedInline, setCopiedInline] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [toast, setToast] = useState(null);
  const [previewScale, setPreviewScale] = useState(1);
  const [previewHeight, setPreviewHeight] = useState(440);

  const exportCardRef = useRef(null);
  const previewWrapRef = useRef(null);
  const previewInnerRef = useRef(null);
  const copiedTimerRef = useRef(null);
  const linkTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  const items = useMemo(
    () => computeQualityBreakdown({ downloadMbps, uploadMbps, pingMs, jitterMs }),
    [downloadMbps, uploadMbps, pingMs, jitterMs]
  );

  const securityInfo = useMemo(() => getSecurityInfo(), []);

  const currentHost = getDisplayHost();
  const displayShareUrl = getDisplayShareUrl();
  const qrTargetUrl =
    typeof window !== 'undefined' && !/localhost|127\.0\.0\.1/i.test(window.location.host || '')
      ? window.location.href
      : 'https://quantum-speedtest.vercel.app/';

  const shareText = useMemo(
    () =>
      buildShareText({
        downloadMbps,
        uploadMbps,
        pingMs,
        jitterMs,
        unit,
        items,
        url: displayShareUrl,
        serverName: activeServerLabel,
        securityLabel: securityInfo.securityShort,
      }),
    [downloadMbps, uploadMbps, pingMs, jitterMs, unit, items, displayShareUrl, activeServerLabel, securityInfo]
  );

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;

  // Keep live 600px PNG preview scaled neatly to fit mobile & desktop modal widths with tight exact height
  useEffect(() => {
    if (!shareOpen) return undefined;
    const updateSize = () => {
      const avail = previewWrapRef.current?.clientWidth || window.innerWidth - 64;
      setPreviewScale(Math.min(1, Math.max(0.42, (avail - 4) / 600)));
      const inner = previewInnerRef.current;
      if (inner) {
        const cardEl = inner.firstElementChild || inner;
        const h = cardEl.offsetHeight;
        if (h > 0) setPreviewHeight(h);
      }
    };
    const raf = requestAnimationFrame(updateSize);
    const t = setTimeout(updateSize, 120);
    let ro;
    if (typeof ResizeObserver !== 'undefined' && previewInnerRef.current) {
      ro = new ResizeObserver(updateSize);
      ro.observe(previewInnerRef.current.firstElementChild || previewInnerRef.current);
      if (previewWrapRef.current) ro.observe(previewWrapRef.current);
    }
    window.addEventListener('resize', updateSize);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      ro?.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [shareOpen, items, ispInfo, unit, activeServerLabel]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      if (linkTimerRef.current) clearTimeout(linkTimerRef.current);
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

  const showToast = (message, duration = 2800) => {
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

  const handleCopyLink = async () => {
    const linkUrl =
      typeof window !== 'undefined'
        ? window.location.href
        : 'https://quantum-speedtest.vercel.app/';
    const ok = await copyTextToClipboard(linkUrl);
    if (ok) {
      if (linkTimerRef.current) clearTimeout(linkTimerRef.current);
      setLinkCopied(true);
      linkTimerRef.current = setTimeout(() => setLinkCopied(false), 2000);
      showToast('Link copied to clipboard!');
    }
  };

  const handleTestAgainClick = () => {
    setShareOpen(false);
    onTestAgain?.();
  };

  const handleChangeServerClick = () => {
    setShareOpen(false);
    onChangeServer?.();
  };

  const renderCardBlob = async () => {
    const node = exportCardRef.current;
    if (!node) throw new Error('Card preview not ready');
    setExporting(true);
    try {
      const canvas = await html2canvas(node, {
        scale: 2,
        backgroundColor: '#0B1221',
        useCORS: true,
        logging: false,
      });
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Failed to encode PNG');
      return blob;
    } finally {
      setExporting(false);
    }
  };

  const tryShareImage = async (blob, { includeText = true } = {}) => {
    if (
      typeof navigator === 'undefined' ||
      typeof navigator.share !== 'function' ||
      typeof navigator.canShare !== 'function'
    ) {
      return 'unsupported';
    }
    const file = new File([blob], 'quantum-speedtest-result.png', { type: 'image/png' });
    if (!navigator.canShare({ files: [file] })) {
      return 'unsupported';
    }
    try {
      await navigator.share(
        includeText
          ? { title: 'Quantum — Internet Speed Test', text: shareText, files: [file] }
          : { title: 'Quantum — Internet Speed Test', files: [file] }
      );
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
      return 'unsupported';
    }
  };

  const handleDownloadPng = async () => {
    try {
      const blob = await renderCardBlob();
      triggerPngDownload(blob, 'quantum-speedtest-result.png');
      showToast('PNG downloaded (quantum-speedtest-result.png)');
    } catch {
      showToast('Could not generate PNG. Please try again.');
    }
  };

  const handleWhatsAppShare = async () => {
    try {
      const blob = await renderCardBlob();
      const res = await tryShareImage(blob, { includeText: true });
      if (res === 'shared') {
        showToast('Shared Info Card PNG to WhatsApp!');
        return;
      }
      if (res === 'cancelled') return;
      triggerPngDownload(blob, 'quantum-speedtest-result.png');
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      showToast('Card PNG downloaded! Attach it in WhatsApp.');
    } catch {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleInstagramShare = async () => {
    try {
      const blob = await renderCardBlob();
      const res = await tryShareImage(blob, { includeText: true });
      if (res === 'shared') {
        showToast('Shared Info Card PNG to Instagram!');
        return;
      }
      if (res === 'cancelled') return;
      triggerPngDownload(blob, 'quantum-speedtest-result.png');
      await copyTextToClipboard(shareText);
      window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
      showToast('Card PNG downloaded & caption copied! Upload it to Instagram.');
    } catch {
      await copyTextToClipboard(shareText);
      showToast('Caption copied! Paste it into your Instagram Story or post.');
      window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    }
  };

  const handleTwitterShare = async () => {
    try {
      const blob = await renderCardBlob();
      const res = await tryShareImage(blob, { includeText: true });
      if (res === 'shared') {
        showToast('Shared Info Card PNG to X!');
        return;
      }
      if (res === 'cancelled') return;
      triggerPngDownload(blob, 'quantum-speedtest-result.png');
      window.open(twitterUrl, '_blank', 'noopener,noreferrer');
      showToast('Card PNG downloaded! Attach it to your post on X.');
    } catch {
      window.open(twitterUrl, '_blank', 'noopener,noreferrer');
    }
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
                aria-label="Open shareable PNG card menu"
                style={{
                  background: `linear-gradient(135deg, ${theme.fillPrimary}, ${theme.fillSecondary})`,
                  borderColor: `${theme.primary}66`,
                  boxShadow: `0 0 18px ${theme.glowPrimary}`,
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition-all hover:brightness-110 whitespace-nowrap"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share Info Card</span>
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

                <div
                  className="grid grid-cols-5 gap-1.5"
                  role="meter"
                  aria-label={`${item.title} quality: ${tier.label} (${tier.score} of 5)`}
                  aria-valuemin={1}
                  aria-valuemax={5}
                  aria-valuenow={tier.score}
                >
                  {[1, 2, 3, 4, 5].map((segment) => (
                    <span
                      key={segment}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        segment <= tier.score ? tier.bar : 'bg-slate-800/95'
                      }`}
                    />
                  ))}
                </div>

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

      {/* Shareable PNG Card Preview & Export Modal */}
      <AnimatePresence>
        {shareOpen && (
          <motion.div
            key="share-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setShareOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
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
                boxShadow: `0 24px 70px rgba(0,0,0,0.7), 0 0 40px ${theme.glowSecondary}`,
              }}
              className="glass-panel relative my-auto w-full max-w-[660px] rounded-2xl border overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-800/80">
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
                      Quantum Info Card — Share &amp; Export
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Live 2× PNG preview with QR code, server info &amp; quality score
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShareOpen(false)}
                  aria-label="Close share card modal"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-800/60 text-slate-300 transition hover:bg-slate-700 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scaled Live Preview */}
              <div className="px-4 sm:px-6 pt-4 pb-0">
                <div
                  ref={previewWrapRef}
                  className="flex w-full items-start justify-center"
                  style={{ height: `${Math.ceil(previewHeight * previewScale)}px` }}
                >
                  <div
                    ref={previewInnerRef}
                    style={{
                      width: '600px',
                      flexShrink: 0,
                      transform: `scale(${previewScale})`,
                      transformOrigin: 'top center',
                    }}
                  >
                    <QuantumShareCard
                      downloadMbps={downloadMbps}
                      uploadMbps={uploadMbps}
                      pingMs={pingMs}
                      jitterMs={jitterMs}
                      unit={unit}
                      items={items}
                      serverLabel={activeServerLabel}
                      ispInfo={ispInfo}
                      isHttps={securityInfo.isHttps}
                      securityShort={securityInfo.securityShort}
                      host={currentHost}
                      url={qrTargetUrl}
                    />
                  </div>
                </div>

                {/* Unscaled off-screen capture node so html2canvas ALWAYS exports crisp 1200px 2× PNG */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'fixed',
                    left: '-9999px',
                    top: '0px',
                    pointerEvents: 'none',
                  }}
                >
                  <QuantumShareCard
                    ref={exportCardRef}
                    id="shareInfoCard"
                    downloadMbps={downloadMbps}
                    uploadMbps={uploadMbps}
                    pingMs={pingMs}
                    jitterMs={jitterMs}
                    unit={unit}
                    items={items}
                    serverLabel={activeServerLabel}
                    ispInfo={ispInfo}
                    isHttps={securityInfo.isHttps}
                    securityShort={securityInfo.securityShort}
                    host={currentHost}
                    url={qrTargetUrl}
                  />
                </div>
              </div>

              {/* 6 Action Buttons (Exact order: Test Again, Change Server, Instagram, X, WhatsApp, Copy Link) */}
              <div className="px-4 sm:px-6 pb-4 mt-3 space-y-2">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {/* 1. Test Again */}
                  <button
                    type="button"
                    onClick={handleTestAgainClick}
                    style={{
                      background: 'linear-gradient(135deg, #22d3ee, #6366f1)',
                      boxShadow: '0 0 18px rgba(34, 211, 238, 0.28)',
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 px-3 py-2.5 text-xs font-bold text-slate-950 transition hover:brightness-110"
                  >
                    <RotateCcw className="h-3.5 w-3.5 stroke-[2.5]" />
                    <span>Test Again</span>
                  </button>

                  {/* 2. Change Server */}
                  <button
                    type="button"
                    onClick={handleChangeServerClick}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3 py-2.5 text-xs font-semibold text-indigo-200 transition hover:border-indigo-400/60 hover:bg-indigo-500/25"
                  >
                    <Server className="h-3.5 w-3.5 text-indigo-300" />
                    <span>Change Server</span>
                  </button>

                  {/* 3. Instagram */}
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={handleInstagramShare}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-pink-500/40 bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-amber-500/15 px-3 py-2.5 text-xs font-semibold text-pink-200 transition hover:border-pink-400/65 hover:brightness-110 disabled:opacity-60"
                  >
                    <Instagram className="h-3.5 w-3.5 text-pink-400" />
                    <span>Instagram</span>
                  </button>

                  {/* 4. X */}
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={handleTwitterShare}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-600/70 bg-slate-800/80 px-3 py-2.5 text-xs font-semibold text-slate-100 transition hover:border-slate-400/80 hover:bg-slate-700/85 disabled:opacity-60"
                  >
                    <XLogo className="h-3.5 w-3.5 text-white" />
                    <span>X</span>
                  </button>

                  {/* 5. WhatsApp */}
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={handleWhatsAppShare}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2.5 text-xs font-semibold text-emerald-200 transition hover:border-emerald-400/65 hover:bg-emerald-500/25 disabled:opacity-60"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                    <span>WhatsApp</span>
                  </button>

                  {/* 6. Copy Link */}
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      linkCopied
                        ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200'
                        : 'border-cyan-400/35 bg-cyan-500/12 text-cyan-200 hover:border-cyan-400/60 hover:bg-cyan-500/20'
                    }`}
                  >
                    {linkCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        <span>Link Copied!</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5 text-cyan-300" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Secondary helpers: Download PNG & Copy text info card */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={handleDownloadPng}
                    className="inline-flex items-center gap-1.5 font-medium text-cyan-300 transition hover:text-cyan-200 disabled:opacity-60"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy()}
                    className="inline-flex items-center gap-1.5 font-medium text-slate-300 transition hover:text-white"
                  >
                    {copiedInline ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span className="text-emerald-300">Copied text card!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy text Info Card</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Inline toast underneath share buttons */}
                <AnimatePresence>
                  {toast && (
                    <motion.div
                      role="status"
                      aria-live="polite"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 2 }}
                      transition={{ duration: 0.16 }}
                      className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-3 py-2 text-[11px] font-semibold text-emerald-200"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{toast}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Viewport-anchored toast confirmation (when modal is closed) */}
      <AnimatePresence>
        {toast && !shareOpen && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-20 right-5 z-[60] max-w-[calc(100vw-2.5rem)] inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-[#0B0F19]/95 px-4 py-2.5 text-xs font-semibold text-emerald-200 shadow-[0_0_24px_rgba(16,185,129,0.25)] backdrop-blur-md"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
