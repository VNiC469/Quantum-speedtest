import React from 'react';
import { ArrowDown, ArrowUp, Radio, Waves } from 'lucide-react';
import { formatMs, formatSpeed, getJitterRating, getPingRating } from '../utils/format';

export default function MetricCards({
  phase,
  unit,
  downloadMbps,
  downloadPeakMbps,
  uploadMbps,
  uploadPeakMbps,
  pingMs,
  jitterMs,
}) {
  const pingRating = getPingRating(pingMs);
  const jitterRating = getJitterRating(jitterMs);

  const cards = [
    {
      id: 'download',
      title: 'Download',
      value: downloadMbps != null ? formatSpeed(downloadMbps, unit) : '—',
      unit,
      sub:
        downloadPeakMbps != null
          ? `Peak ${formatSpeed(downloadPeakMbps, unit)} ${unit}`
          : '4 parallel streams',
      subColor: 'text-slate-400',
      icon: ArrowDown,
      accent: 'text-cyan-400',
      iconBg: 'bg-cyan-500/12 border-cyan-400/25',
      activeRing: 'border-cyan-400/50 shadow-[0_0_24px_rgba(34,211,238,0.16)]',
      topBar: 'via-cyan-400',
      isActive: phase === 'download',
    },
    {
      id: 'upload',
      title: 'Upload',
      value: uploadMbps != null ? formatSpeed(uploadMbps, unit) : '—',
      unit,
      sub:
        uploadPeakMbps != null
          ? `Peak ${formatSpeed(uploadPeakMbps, unit)} ${unit}`
          : 'XHR live progress',
      subColor: 'text-slate-400',
      icon: ArrowUp,
      accent: 'text-fuchsia-400',
      iconBg: 'bg-fuchsia-500/12 border-fuchsia-400/25',
      activeRing: 'border-fuchsia-400/50 shadow-[0_0_24px_rgba(192,132,252,0.16)]',
      topBar: 'via-fuchsia-400',
      isActive: phase === 'upload',
    },
    {
      id: 'ping',
      title: 'Ping',
      value: pingMs != null ? formatMs(pingMs) : '—',
      unit: 'ms',
      sub: pingRating ? pingRating.label : 'Median of 10 probes',
      subColor: pingRating ? pingRating.color : 'text-slate-400',
      icon: Radio,
      accent: 'text-amber-400',
      iconBg: 'bg-amber-500/12 border-amber-400/25',
      activeRing: 'border-amber-400/50 shadow-[0_0_24px_rgba(251,191,36,0.15)]',
      topBar: 'via-amber-400',
      isActive: phase === 'ping',
    },
    {
      id: 'jitter',
      title: 'Jitter',
      value: jitterMs != null ? formatMs(jitterMs) : '—',
      unit: 'ms',
      sub: jitterRating ? jitterRating.label : 'Mean probe deviation',
      subColor: jitterRating ? jitterRating.color : 'text-slate-400',
      icon: Waves,
      accent: 'text-emerald-400',
      iconBg: 'bg-emerald-500/12 border-emerald-400/25',
      activeRing: 'border-emerald-400/50 shadow-[0_0_24px_rgba(16,185,129,0.15)]',
      topBar: 'via-emerald-400',
      isActive: phase === 'ping',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            className={`glass-panel relative overflow-hidden rounded-2xl p-4 sm:p-5 transition-all duration-300 ${
              card.isActive ? card.activeRing : 'hover:border-slate-600/40'
            }`}
          >
            {card.isActive && (
              <div
                className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent ${card.topBar} to-transparent opacity-90`}
              />
            )}

            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-400">
                {card.title}
              </span>
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-lg border ${card.iconBg}`}
              >
                <Icon className={`h-3.5 w-3.5 ${card.accent}`} />
              </div>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-2xl sm:text-[1.75rem] font-bold tracking-tight text-white tabular-nums">
                {card.value}
              </span>
              <span className={`text-xs font-semibold ${card.accent}`}>{card.unit}</span>
            </div>

            <div className={`mt-1.5 text-[11px] font-medium truncate ${card.subColor}`}>
              {card.sub}
            </div>
          </div>
        );
      })}
    </div>
  );
}
