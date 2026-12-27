import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Info, Mail, Shield, X } from 'lucide-react';
import { COOL_GRADIENTS } from '../utils/themes';

const MODAL_CONTENT = {
  about: {
    title: 'About Quantum',
    icon: Info,
    body: (
      <div className="space-y-3 text-xs leading-relaxed text-slate-300">
        <p>
          <strong className="text-white">Quantum</strong> is a free, lightweight, dark-mode internet
          speed test built to measure your real-world connection quality directly inside your
          browser—with no app install, account, or clutter.
        </p>
        <p>
          Every test runs three sequential phases directly against global{' '}
          <strong className="text-cyan-300">Cloudflare Speed Test CDN</strong> endpoints:
        </p>
        <ul className="space-y-1.5 list-disc pl-5 marker:text-cyan-400">
          <li>
            <strong className="text-slate-100">Download:</strong> 4 parallel streams for ~9 seconds
            (discarding the first 1 second TCP slow-start ramp-up).
          </li>
          <li>
            <strong className="text-slate-100">Ping &amp; Jitter:</strong> 10 sequential minimal
            probes measuring median latency and consecutive deviation.
          </li>
          <li>
            <strong className="text-slate-100">Upload:</strong> 4 parallel streams sending
            uncompressible random binary payloads via <code className="font-mono text-slate-200">XMLHttpRequest</code> live progress events.
          </li>
        </ul>
        <p className="text-slate-400">
          After each test completes, Quantum translates raw Mbps and millisecond values into
          easy-to-read ratings for Browsing, Gaming, Streaming, and Video Calling.
        </p>
      </div>
    ),
  },
  contact: {
    title: 'Contact',
    icon: Mail,
    body: (
      <div className="space-y-3 text-xs leading-relaxed text-slate-300">
        <p>
          Have feedback, found a bug, or have a question about Quantum? Reach out using any of the
          channels below:
        </p>
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400">Email</span>
            <a
              href="mailto:contact@YOUR_DOMAIN.com"
              className="font-mono text-cyan-300 hover:text-cyan-200 transition"
            >
              contact@YOUR_DOMAIN.com
            </a>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400">Source &amp; Issues</span>
            <a
              href="https://github.com/VNiC469/Quantum-speedtest/issues"
              target="_blank"
              rel="noreferrer"
              className="font-mono text-cyan-300 hover:text-cyan-200 transition"
            >
              GitHub Issues
            </a>
          </div>
        </div>
        <p className="text-[11px] text-slate-500">
          Tip: Before submitting for AdSense review, replace{' '}
          <code className="font-mono text-slate-400">contact@YOUR_DOMAIN.com</code> with your real
          monitored email address.
        </p>
      </div>
    ),
  },
  privacy: {
    title: 'Privacy Policy',
    icon: Shield,
    body: (
      <div className="space-y-3 text-xs leading-relaxed text-slate-300">
        <p className="text-[11px] text-slate-400">Last updated: December 28, 2026</p>
        <div>
          <h3 className="font-semibold text-white mb-1">1. Local Storage (Test History)</h3>
          <p>
            Quantum runs entirely in your browser with no external user database. Your last 10 speed
            test results (timestamp, download, upload, ping, and jitter) are saved strictly inside
            your browser&apos;s <code className="font-mono text-slate-200">localStorage</code> so
            you can compare runs across sessions. We do not transmit or store your test history on
            our servers, and you can delete it anytime using the{' '}
            <strong className="text-slate-100">Clear History</strong> button.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-white mb-1">2. Speed Test Requests</h3>
          <p>
            To measure real internet throughput, your browser communicates directly with public{' '}
            <strong className="text-slate-100">Cloudflare Speed Test CDN</strong> endpoints (
            <code className="font-mono text-slate-200">speed.cloudflare.com</code>). Cloudflare
            handles those requests under its own privacy policy, including standard technical
            routing data such as IP address.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-white mb-1">
            3. Third-Party Advertising Cookies (Google AdSense)
          </h3>
          <p>
            We use (or may use) <strong className="text-slate-100">Google AdSense</strong> to serve
            ads on this site. Third-party vendors, including Google, use cookies to serve ads based
            on a user&apos;s prior visits to this website or other websites. Google&apos;s use of
            advertising cookies enables it and its partners to serve personalized ads based on your
            visits to this site and/or other sites on the Internet.
          </p>
          <p className="mt-1.5 text-slate-400">
            You may opt out of personalized advertising anytime by visiting{' '}
            <a
              href="https://adssettings.google.com"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-300 underline decoration-cyan-400/40 hover:text-cyan-200"
            >
              Google Ad Settings
            </a>{' '}
            or{' '}
            <a
              href="https://www.aboutads.info/choices/"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-300 underline decoration-cyan-400/40 hover:text-cyan-200"
            >
              aboutads.info
            </a>
            .
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-white mb-1">4. Policy Updates</h3>
          <p>
            We may update this Privacy Policy periodically as Quantum evolves. Any changes will be
            posted directly in this dialog with an updated effective date.
          </p>
        </div>
      </div>
    ),
  },
};

export default function InfoModal({ activeModal, onClose, theme = COOL_GRADIENTS[0] }) {
  useEffect(() => {
    if (!activeModal) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeModal, onClose]);

  const entry = activeModal ? MODAL_CONTENT[activeModal] : null;
  const Icon = entry?.icon || Info;

  return (
    <AnimatePresence>
      {entry && (
        <motion.div
          key="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <motion.div
            key="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="info-modal-title"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel relative w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-lg border"
                  style={{
                    background: `linear-gradient(135deg, ${theme.fillPrimary}, ${theme.fillSecondary})`,
                    borderColor: `${theme.primary}45`,
                  }}
                >
                  <Icon className="h-4 w-4 text-white" />
                </div>
                <h2 id="info-modal-title" className="text-sm sm:text-base font-semibold text-white">
                  {entry.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-800/60 text-slate-300 transition hover:bg-slate-700 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto px-5 py-4">{entry.body}</div>

            {/* Footer */}
            <div className="flex justify-end px-5 py-3 border-t border-slate-800/80 bg-slate-950/35">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-700"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
