import React, { useMemo } from 'react';
import { Activity } from 'lucide-react';
import { convertSpeed, formatMs, formatSpeed } from '../utils/format';
import { COOL_GRADIENTS } from '../utils/themes';

function buildPath(raw, maxT, maxVal, unit, padX, padTop, plotW, plotH) {
  if (!raw || raw.length === 0) return null;
  const pts = raw.map((p) => {
    const x = padX + (p.t / maxT) * plotW;
    const y = padTop + plotH - (convertSpeed(p.mbps, unit) / maxVal) * plotH;
    return { x, y };
  });
  const linePath = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const lastPt = pts[pts.length - 1];
  const firstPt = pts[0];
  const base = padTop + plotH;
  const areaPath = `${linePath} L ${lastPt.x.toFixed(1)} ${base.toFixed(1)} L ${firstPt.x.toFixed(1)} ${base.toFixed(1)} Z`;

  const measured = raw.filter((p) => !p.isWarmup).map((p) => p.mbps);
  const src = measured.length ? measured : raw.map((p) => p.mbps);
  const peakMbps = Math.max(...src);
  const avgMbps = src.reduce((a, b) => a + b, 0) / src.length;

  return { linePath, areaPath, lastPt, peakMbps, avgMbps };
}

export default function SpeedSparkline({
  phase = 'idle',
  activeSeries = [],
  downloadSeries = [],
  uploadSeries = [],
  pingSamples = [],
  unit = 'Mbps',
  warmupSec = 1,
  durationSec = 9,
  theme = COOL_GRADIENTS[0],
}) {
  const width = 640;
  const height = 124;
  const padX = 12;
  const padTop = 16;
  const padBottom = 18;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const dlRaw = phase === 'download' ? activeSeries : downloadSeries;
  const ulRaw = phase === 'upload' ? activeSeries : uploadSeries;

  const isPingView = phase === 'ping';
  const hasSpeedData = (dlRaw && dlRaw.length > 0) || (ulRaw && ulRaw.length > 0);

  const pingChart = useMemo(() => {
    if (!isPingView || !pingSamples.length) return null;
    const maxVal = Math.max(10, ...pingSamples) * 1.2;
    const minVal = Math.min(...pingSamples);
    const avgVal = pingSamples.reduce((a, b) => a + b, 0) / pingSamples.length;
    const bars = pingSamples.map((ms, i) => {
      const barW = (plotW / 10) * 0.58;
      const x = padX + (plotW / 10) * i + (plotW / 10 - barW) / 2;
      const barH = Math.max(4, (ms / maxVal) * plotH);
      const y = padTop + plotH - barH;
      return { x, y, w: barW, h: barH, ms };
    });
    return {
      bars,
      minText: `${formatMs(minVal)} ms`,
      avgText: `${formatMs(avgVal)} ms`,
      peakText: `${formatMs(Math.max(...pingSamples))} ms`,
    };
  }, [isPingView, pingSamples, plotW, plotH]);

  const dualChart = useMemo(() => {
    if (isPingView || !hasSpeedData) return null;

    const allPoints = [...(dlRaw || []), ...(ulRaw || [])];
    const maxT = Math.max(durationSec, ...allPoints.map((p) => p.t || 0));
    const maxVal = Math.max(
      1,
      ...allPoints.map((p) => convertSpeed(p.mbps, unit))
    ) * 1.18;

    const dl = buildPath(dlRaw, maxT, maxVal, unit, padX, padTop, plotW, plotH);
    const ul = buildPath(ulRaw, maxT, maxVal, unit, padX, padTop, plotW, plotH);
    const warmupX = padX + (warmupSec / maxT) * plotW;

    return { dl, ul, warmupX };
  }, [isPingView, hasSpeedData, dlRaw, ulRaw, durationSec, unit, plotW, plotH, warmupSec]);

  return (
    <div className="glass-panel w-full rounded-2xl p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
          <Activity className="h-3.5 w-3.5" style={{ color: theme.primary }} />
          <span>
            {isPingView
              ? 'Ping Response Profile (10 sequential probes)'
              : 'Dual-Line Throughput Stability (Download & Upload)'}
          </span>
        </div>

        {isPingView && pingChart ? (
          <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-slate-400">
            <span>
              Min <strong className="text-slate-200 font-semibold">{pingChart.minText}</strong>
            </span>
            <span>
              Avg <strong className="text-slate-200 font-semibold">{pingChart.avgText}</strong>
            </span>
            <span>
              Peak <strong className="text-white font-semibold">{pingChart.peakText}</strong>
            </span>
          </div>
        ) : dualChart ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: theme.primary,
                  boxShadow: `0 0 8px ${theme.primary}`,
                }}
              />
              <span className="font-sans text-slate-400">Down</span>
              {dualChart.dl ? (
                <strong className="text-white font-semibold">
                  {formatSpeed(dualChart.dl.avgMbps, unit)}{' '}
                  <span className="font-normal text-slate-500">
                    (pk {formatSpeed(dualChart.dl.peakMbps, unit)})
                  </span>
                </strong>
              ) : (
                <span className="text-slate-600">—</span>
              )}
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: theme.secondary,
                  boxShadow: `0 0 8px ${theme.secondary}`,
                }}
              />
              <span className="font-sans text-slate-400">Up</span>
              {dualChart.ul ? (
                <strong className="text-white font-semibold">
                  {formatSpeed(dualChart.ul.avgMbps, unit)}{' '}
                  <span className="font-normal text-slate-500">
                    (pk {formatSpeed(dualChart.ul.peakMbps, unit)})
                  </span>
                </strong>
              ) : (
                <span className="text-slate-600">—</span>
              )}
            </span>
          </div>
        ) : (
          <span className="font-mono text-[11px] text-slate-500">
            Waiting for test start
          </span>
        )}
      </div>

      <div className="relative h-[124px] w-full overflow-hidden rounded-xl bg-[#070a12]/80 border border-slate-800/70">
        {isPingView && pingChart ? (
          <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" preserveAspectRatio="none">
            <defs>
              <linearGradient id="quantumPingBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.primary} stopOpacity="0.95" />
                <stop offset="100%" stopColor={theme.secondary} stopOpacity="0.35" />
              </linearGradient>
            </defs>
            {[0.33, 0.66, 1].map((r) => (
              <line
                key={r}
                x1={padX}
                x2={width - padX}
                y1={padTop + plotH * r}
                y2={padTop + plotH * r}
                stroke="rgba(148,163,184,0.1)"
                strokeDasharray="3 5"
              />
            ))}
            {pingChart.bars.map((bar, idx) => (
              <rect
                key={idx}
                x={bar.x}
                y={bar.y}
                width={bar.w}
                height={bar.h}
                rx="4"
                fill="url(#quantumPingBarGrad)"
              />
            ))}
          </svg>
        ) : !dualChart ? (
          <div className="flex h-full w-full items-center justify-center">
            <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full opacity-45">
              {[0.25, 0.5, 0.75].map((r) => (
                <line
                  key={r}
                  x1={padX}
                  x2={width - padX}
                  y1={padTop + plotH * r}
                  y2={padTop + plotH * r}
                  stroke="rgba(148,163,184,0.16)"
                  strokeDasharray="4 6"
                />
              ))}
              <path
                d={`M ${padX} ${height * 0.64} Q ${width * 0.25} ${height * 0.48}, ${width * 0.5} ${height * 0.56} T ${width - padX} ${height * 0.44}`}
                fill="none"
                stroke={theme.primary}
                strokeOpacity="0.45"
                strokeWidth="1.75"
              />
              <path
                d={`M ${padX} ${height * 0.74} Q ${width * 0.3} ${height * 0.62}, ${width * 0.6} ${height * 0.68} T ${width - padX} ${height * 0.58}`}
                fill="none"
                stroke={theme.secondary}
                strokeOpacity="0.4"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            </svg>
            <span className="absolute text-xs text-slate-400">
              Press <span className="font-semibold text-white">GO</span> to plot live Download &amp; Upload curves
            </span>
          </div>
        ) : (
          <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" preserveAspectRatio="none">
            <defs>
              <linearGradient id="quantumDownArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.fillPrimary} />
                <stop offset="100%" stopColor="rgba(11, 15, 25, 0)" />
              </linearGradient>
              <linearGradient id="quantumUpArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.fillSecondary} />
                <stop offset="100%" stopColor="rgba(11, 15, 25, 0)" />
              </linearGradient>
            </defs>

            {/* Horizontal reference grid */}
            {[0.25, 0.5, 0.75, 1].map((r) => (
              <line
                key={r}
                x1={padX}
                x2={width - padX}
                y1={padTop + plotH * r}
                y2={padTop + plotH * r}
                stroke="rgba(148,163,184,0.09)"
                strokeDasharray="3 6"
              />
            ))}

            {/* 1s TCP slow-start warmup marker */}
            <line
              x1={dualChart.warmupX}
              x2={dualChart.warmupX}
              y1={padTop}
              y2={padTop + plotH}
              stroke="rgba(251, 191, 36, 0.45)"
              strokeDasharray="3 4"
              strokeWidth="1.2"
              vectorEffect="non-scaling-stroke"
            />

            {/* Download curve & area */}
            {dualChart.dl && (
              <>
                <path d={dualChart.dl.areaPath} fill="url(#quantumDownArea)" />
                <path
                  d={dualChart.dl.linePath}
                  fill="none"
                  stroke={theme.primary}
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}

            {/* Upload curve & area */}
            {dualChart.ul && (
              <>
                <path d={dualChart.ul.areaPath} fill="url(#quantumUpArea)" />
                <path
                  d={dualChart.ul.linePath}
                  fill="none"
                  stroke={theme.secondary}
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}
          </svg>
        )}

        {/* Crisp HTML overlays so labels & dots never distort */}
        {dualChart && (
          <>
            <span
              className="pointer-events-none absolute top-2 font-mono text-[10px] text-amber-300/80 whitespace-nowrap"
              style={{ left: `calc(${(dualChart.warmupX / width) * 100}% + 6px)` }}
            >
              1s ramp-up discarded
            </span>

            {dualChart.dl?.lastPt && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
                style={{
                  left: `${(dualChart.dl.lastPt.x / width) * 100}%`,
                  top: `${(dualChart.dl.lastPt.y / height) * 100}%`,
                  boxShadow: `0 0 0 4px ${theme.fillPrimary}, 0 0 12px ${theme.primary}`,
                }}
              />
            )}
            {dualChart.ul?.lastPt && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
                style={{
                  left: `${(dualChart.ul.lastPt.x / width) * 100}%`,
                  top: `${(dualChart.ul.lastPt.y / height) * 100}%`,
                  boxShadow: `0 0 0 4px ${theme.fillSecondary}, 0 0 12px ${theme.secondary}`,
                }}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
