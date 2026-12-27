import React from 'react';
import { Clock, Trash2, History } from 'lucide-react';
import { formatMs, formatSpeed, formatTimestamp } from '../utils/format';

export default function HistoryPanel({ history, unit, onClear }) {
  return (
    <section className="glass-panel w-full rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800/90 border border-slate-700/60">
            <History className="h-3.5 w-3.5 text-slate-300" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Test History</h2>
            <p className="text-[11px] text-slate-400">
              Last {history.length} of 10 saved locally
            </p>
          </div>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear History
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
          <Clock className="h-7 w-7 text-slate-600 mb-2" />
          <p className="text-sm font-medium text-slate-400">No tests recorded yet</p>
          <p className="text-xs text-slate-500 mt-0.5">
            Completed measurements will automatically be saved here.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800/70 bg-slate-900/40 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 px-5">Time</th>
                  <th className="py-2.5 px-4">Server</th>
                  <th className="py-2.5 px-4 text-right">Download</th>
                  <th className="py-2.5 px-4 text-right">Upload</th>
                  <th className="py-2.5 px-4 text-right">Ping</th>
                  <th className="py-2.5 px-5 text-right">Jitter</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums">
                {history.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-slate-800/30"
                  >
                    <td className="py-3 px-5 font-sans text-slate-300 whitespace-nowrap">
                      {formatTimestamp(item.timestamp)}
                    </td>
                    <td className="py-3 px-4 font-sans text-slate-300 max-w-[240px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="truncate">
                          {item.serverLabel || 'Cloudflare CDN — Global Edge'}
                        </span>
                        {item.serverMode && (
                          <span
                            className={`shrink-0 rounded-full border px-1.5 py-[1px] text-[9px] font-semibold ${
                              item.serverMode === 'manual'
                                ? 'border-indigo-400/35 bg-indigo-500/12 text-indigo-300'
                                : 'border-cyan-400/35 bg-cyan-500/12 text-cyan-300'
                            }`}
                          >
                            {item.serverMode === 'manual' ? 'Manual' : 'Auto'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-cyan-300 whitespace-nowrap">
                      {formatSpeed(item.downloadMbps, unit)}{' '}
                      <span className="text-[10px] font-normal text-slate-500">{unit}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-fuchsia-300 whitespace-nowrap">
                      {formatSpeed(item.uploadMbps, unit)}{' '}
                      <span className="text-[10px] font-normal text-slate-500">{unit}</span>
                    </td>
                    <td className="py-3 px-4 text-right text-amber-300 whitespace-nowrap">
                      {formatMs(item.pingMs)}{' '}
                      <span className="text-[10px] text-slate-500">ms</span>
                    </td>
                    <td className="py-3 px-5 text-right text-emerald-300 whitespace-nowrap">
                      {formatMs(item.jitterMs)}{' '}
                      <span className="text-[10px] text-slate-500">ms</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-slate-800/70">
            {history.map((item) => (
              <div key={item.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-300 shrink-0">
                    {formatTimestamp(item.timestamp)}
                  </span>
                  <span className="inline-flex items-center gap-1 min-w-0 truncate text-[10.5px] text-slate-400">
                    <span className="truncate">
                      {item.serverLabel || 'Cloudflare CDN — Global Edge'}
                    </span>
                    {item.serverMode && (
                      <span
                        className={`shrink-0 rounded-full border px-1.5 py-[1px] text-[8.5px] font-semibold ${
                          item.serverMode === 'manual'
                            ? 'border-indigo-400/35 bg-indigo-500/12 text-indigo-300'
                            : 'border-cyan-400/35 bg-cyan-500/12 text-cyan-300'
                        }`}
                      >
                        {item.serverMode === 'manual' ? 'Manual' : 'Auto'}
                      </span>
                    )}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 font-mono text-xs tabular-nums">
                  <div>
                    <div className="font-sans text-[10px] text-slate-500">Down</div>
                    <div className="font-semibold text-cyan-300">
                      {formatSpeed(item.downloadMbps, unit)}
                    </div>
                  </div>
                  <div>
                    <div className="font-sans text-[10px] text-slate-500">Up</div>
                    <div className="font-semibold text-fuchsia-300">
                      {formatSpeed(item.uploadMbps, unit)}
                    </div>
                  </div>
                  <div>
                    <div className="font-sans text-[10px] text-slate-500">Ping</div>
                    <div className="text-amber-300">{formatMs(item.pingMs)} ms</div>
                  </div>
                  <div>
                    <div className="font-sans text-[10px] text-slate-500">Jitter</div>
                    <div className="text-emerald-300">{formatMs(item.jitterMs)} ms</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
