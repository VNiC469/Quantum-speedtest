import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Globe,
  Radio,
  Server,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { ISP_SERVERS, getSecurityInfo, getServerById } from '../utils/connectionInfo';
import { COOL_GRADIENTS } from '../utils/themes';

export default function ServerSecurityStrip({
  selectedServerId = 'auto',
  onSelectServer,
  ispInfo = { status: 'loading', display: 'Detecting ISP…' },
  theme = COOL_GRADIENTS[0],
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const selectedServer = useMemo(
    () => getServerById(selectedServerId),
    [selectedServerId]
  );
  const security = useMemo(() => getSecurityInfo(), []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  return (
    <section
      aria-label="ISP server selector and connection security status"
      className="glass-panel relative z-20 w-full rounded-2xl p-3 sm:p-4 space-y-3"
    >
      {/* Top Row: ISP / Data Server Selector + subtle detected "Your ISP" pill */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="relative flex-1 sm:max-w-md" ref={dropdownRef}>
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              Data Server
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              className="flex flex-1 min-w-0 items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-slate-900/85 px-3 py-2 text-left text-xs font-medium text-slate-100 transition hover:border-slate-500/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                    boxShadow: `0 0 8px ${theme.primary}`,
                  }}
                />
                <span className="truncate">{selectedServer.label}</span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
                  menuOpen ? 'rotate-180 text-white' : ''
                }`}
              />
            </button>
          </div>

          {/* Custom dark-mode glassmorphic dropdown menu */}
          <AnimatePresence>
            {menuOpen && (
              <motion.ul
                role="listbox"
                aria-label="Select ISP or Data Server"
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.14 }}
                style={{
                  borderColor: `${theme.primary}40`,
                  boxShadow: `0 20px 45px rgba(0,0,0,0.65), 0 0 24px ${theme.glowSecondary}`,
                }}
                className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border bg-[#0d1322]/95 p-1 backdrop-blur-xl"
              >
                {ISP_SERVERS.map((server) => {
                  const isSelected = server.id === selectedServer.id;
                  return (
                    <li key={server.id} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectServer?.(server.id);
                          setMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition ${
                          isSelected
                            ? 'bg-slate-800/90 text-white font-semibold'
                            : 'text-slate-300 hover:bg-slate-800/55 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{server.label}</span>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 shrink-0" style={{ color: theme.primary }} />
                        )}
                      </button>
                    </li>
                  );
                })}
                <li className="mt-1 border-t border-slate-800/80 px-3 py-1.5 text-[10px] text-slate-500">
                  Throughput measured via Cloudflare global CDN edge
                </li>
              </motion.ul>
            )}
          </AnimatePresence>
        </div>

        {/* Subtle auto-detected "Your ISP" pill */}
        <div className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-full border border-slate-700/75 bg-slate-900/75 px-2.5 py-1 text-[10.5px] text-slate-300 max-w-full">
          <Radio
            className="h-3 w-3 shrink-0"
            style={{ color: ispInfo.status === 'ok' ? theme.primary : '#94a3b8' }}
          />
          <span className="text-slate-400 shrink-0">Your ISP:</span>
          <span className="truncate font-medium text-slate-100">{ispInfo.display}</span>
        </div>
      </div>

      {/* Bottom Row: 3 Compact Glassmorphic Status Badges */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {/* Badge 1: Test Server */}
        <div className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-900/50 px-3.5 py-2.5 min-w-0">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
            style={{
              background: `linear-gradient(135deg, ${theme.fillPrimary}, ${theme.fillSecondary})`,
              borderColor: `${theme.primary}40`,
            }}
          >
            <Server className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Test Server
            </div>
            <div className="truncate text-xs font-semibold text-white">
              {selectedServer.label}
            </div>
          </div>
        </div>

        {/* Badge 2: Your Network / ISP */}
        <div className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-900/50 px-3.5 py-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-800/75 text-cyan-300">
            <Globe className="h-4 w-4" style={{ color: theme.primary }} />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Your Network / ISP
            </div>
            <div className="truncate text-xs font-semibold text-slate-100">
              {ispInfo.display}
            </div>
          </div>
        </div>

        {/* Badge 3: Security Status */}
        <div
          className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 min-w-0 ${
            security.isHttps
              ? 'border-emerald-500/25 bg-emerald-500/[0.06]'
              : 'border-amber-500/30 bg-amber-500/[0.07]'
          }`}
        >
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
              security.isHttps
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-400'
                : 'border-amber-400/35 bg-amber-500/15 text-amber-400'
            }`}
          >
            {security.isHttps ? (
              <ShieldCheck className="h-4 w-4" />
            ) : (
              <ShieldAlert className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Security Status
            </div>
            <div className="mt-0.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                  security.isHttps
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
                }`}
              >
                {security.securityBadge}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
