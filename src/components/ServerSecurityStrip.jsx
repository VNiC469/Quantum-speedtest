import React, { useMemo } from 'react';
import { Globe, Lock, ShieldAlert, ShieldCheck, Unlock } from 'lucide-react';
import { getConnectionInfo } from '../utils/connectionInfo';
import { COOL_GRADIENTS } from '../utils/themes';

export default function ServerSecurityStrip({ theme = COOL_GRADIENTS[0] }) {
  const info = useMemo(() => getConnectionInfo(), []);

  return (
    <section
      aria-label="Server and connection security details"
      className="glass-panel w-full rounded-2xl p-3 sm:p-3.5"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3">
        {/* Card 1: Test Server */}
        <div className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-900/50 px-3.5 py-2.5 min-w-0">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
            style={{
              background: `linear-gradient(135deg, ${theme.fillPrimary}, ${theme.fillSecondary})`,
              borderColor: `${theme.primary}40`,
            }}
          >
            <Globe className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Test Server
            </div>
            <div className="truncate text-xs font-semibold text-white">
              {info.serverName}
            </div>
            <div className="truncate font-mono text-[10px] text-slate-400">
              {info.serverNode} · {info.serverEndpoint}
            </div>
          </div>
        </div>

        {/* Card 2: Connection Security */}
        <div
          className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 min-w-0 ${
            info.isHttps
              ? 'border-emerald-500/25 bg-emerald-500/[0.06]'
              : 'border-amber-500/30 bg-amber-500/[0.07]'
          }`}
        >
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
              info.isHttps
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-400'
                : 'border-amber-400/35 bg-amber-500/15 text-amber-400'
            }`}
          >
            {info.isHttps ? (
              <ShieldCheck className="h-4 w-4" />
            ) : (
              <ShieldAlert className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Connection Security
            </div>
            <div className="mt-0.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                  info.isHttps
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-400/35 bg-amber-500/15 text-amber-300'
                }`}
              >
                {info.securityLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Security Status */}
        <div className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-900/50 px-3.5 py-2.5 min-w-0">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
              info.isHttps
                ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-400/25 bg-amber-500/10 text-amber-300'
            }`}
          >
            {info.isHttps ? (
              <Lock className="h-4 w-4" />
            ) : (
              <Unlock className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Security Status
            </div>
            <div
              className={`truncate text-xs font-semibold ${
                info.isHttps ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              {info.securityStatus}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
