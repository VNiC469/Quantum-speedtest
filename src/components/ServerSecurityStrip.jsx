import React, { useMemo } from 'react';
import { Globe, Server, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { getSecurityInfo } from '../utils/connectionInfo';
import { COOL_GRADIENTS } from '../utils/themes';

export default function ServerSecurityStrip({
  activeServer,
  isAutoSelected = false,
  ispInfo = { status: 'loading', display: 'Detecting ISP…' },
  theme = COOL_GRADIENTS[0],
}) {
  const security = useMemo(() => getSecurityInfo(), []);

  return (
    <section
      aria-label="Active server and connection security status"
      className="glass-panel w-full rounded-2xl p-3 sm:p-3.5"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {/* Badge 1: Active Test Server */}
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
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Test Server
              </span>
              {isAutoSelected ? (
                <span
                  title="Auto-selected (Best for your region)"
                  className="inline-flex items-center gap-0.5 rounded-full border border-cyan-400/35 bg-cyan-500/12 px-1.5 py-[1px] text-[9px] font-semibold text-cyan-300 whitespace-nowrap"
                >
                  <Sparkles className="h-2.5 w-2.5" />
                  Auto
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-indigo-400/35 bg-indigo-500/12 px-1.5 py-[1px] text-[9px] font-semibold text-indigo-300 whitespace-nowrap">
                  Manual
                </span>
              )}
            </div>
            <div className="truncate text-xs font-semibold text-white">
              {activeServer?.label || 'Cloudflare CDN — Global Edge'}
            </div>
          </div>
        </div>

        {/* Badge 2: Your Network / ISP */}
        <div className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-900/50 px-3.5 py-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-800/75">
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
