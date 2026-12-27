import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Gamepad2, Globe2, Sparkles, Tv, Video } from 'lucide-react';
import { computeQualityBreakdown } from '../utils/qualityScore';

const FACTOR_ICONS = {
  browsing: Globe2,
  gaming: Gamepad2,
  streaming: Tv,
  'video-calling': Video,
};

export default function QualityBreakdown({ downloadMbps, uploadMbps, pingMs, jitterMs }) {
  const items = useMemo(
    () => computeQualityBreakdown({ downloadMbps, uploadMbps, pingMs, jitterMs }),
    [downloadMbps, uploadMbps, pingMs, jitterMs]
  );

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="glass-panel w-full rounded-2xl p-4 sm:p-5"
      aria-label="Connection Quality Breakdown"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-400/25 bg-cyan-500/12">
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Connection Quality Breakdown</h2>
            <p className="text-[11px] text-slate-400">
              Real-world experience ratings based on Download, Upload, Ping &amp; Jitter
            </p>
          </div>
        </div>

        {/* Compact 5-tier scale legend */}
        <div className="hidden sm:flex items-center gap-2 text-[10px] font-medium text-slate-500">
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
  );
}
