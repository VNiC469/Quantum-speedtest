import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { convertSpeed, formatMs } from '../utils/format';
import { COOL_GRADIENTS } from '../utils/themes';

// Non-linear scale anchors so both 10 Mbps WAN and 1,000+ Mbps LAN look balanced
const BASE_TICKS_MBPS = [0, 5, 10, 25, 50, 100, 250, 500, 1000];
const HIGH_TICKS_MBPS = [0, 25, 50, 100, 250, 500, 1000, 2500, 5000];

const START_ANGLE = -132; // degrees from 12 o'clock
const END_ANGLE = 132;
const SWEEP = END_ANGLE - START_ANGLE; // 264 deg
const CX = 210;
const CY = 200;
const RADIUS = 166;
const INNER_RADIUS = 148;

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function valueToRatio(valueMbps, ticks) {
  if (valueMbps <= 0) return 0;
  const maxTick = ticks[ticks.length - 1];
  if (valueMbps >= maxTick) return 1;

  const segments = ticks.length - 1;
  for (let i = 0; i < segments; i += 1) {
    const low = ticks[i];
    const high = ticks[i + 1];
    if (valueMbps >= low && valueMbps <= high) {
      const localRatio = (valueMbps - low) / (high - low);
      return (i + localRatio) / segments;
    }
  }
  return 0;
}

const PHASE_PALETTE = {
  idle: {
    start: '#22d3ee',
    end: '#6366f1',
    glow: 'rgba(34, 211, 238, 0.28)',
    label: 'READY',
    text: 'text-slate-300',
    badge: 'bg-slate-800/80 text-slate-300 border-slate-700/70',
  },
  ping: {
    start: '#a78bfa',
    end: '#f59e0b',
    glow: 'rgba(167, 139, 250, 0.35)',
    label: 'PING TEST',
    text: 'text-amber-300',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  },
  download: {
    start: '#06b6d4',
    end: '#22d3ee',
    glow: 'rgba(34, 211, 238, 0.45)',
    label: 'DOWNLOAD',
    text: 'text-cyan-300',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35',
  },
  upload: {
    start: '#8b5cf6',
    end: '#d946ef',
    glow: 'rgba(192, 132, 252, 0.45)',
    label: 'UPLOAD',
    text: 'text-fuchsia-300',
    badge: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/35',
  },
  complete: {
    start: '#10b981',
    end: '#22d3ee',
    glow: 'rgba(16, 185, 129, 0.32)',
    label: 'COMPLETE',
    text: 'text-emerald-300',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
  },
  error: {
    start: '#f43f5e',
    end: '#fb7185',
    glow: 'rgba(244, 63, 94, 0.32)',
    label: 'ERROR',
    text: 'text-rose-300',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
  },
};

export default function SpeedGauge({
  phase = 'idle',
  speedMbps = 0,
  peakSeenMbps = 0,
  pingMs = null,
  unit = 'Mbps',
  phaseProgress = 0,
  isWarmup = false,
  statusText = '',
  theme = COOL_GRADIENTS[0],
  children,
}) {
  const basePalette = PHASE_PALETTE[phase] || PHASE_PALETTE.idle;
  const palette =
    phase === 'error'
      ? basePalette
      : {
          ...basePalette,
          start: theme.primary,
          end: theme.secondary,
          glow: theme.glowPrimary,
        };

  // Automatically shift to higher scale when local LAN exceeds 1,000 Mbps
  const ticks = useMemo(
    () => (Math.max(speedMbps, peakSeenMbps) > 950 ? HIGH_TICKS_MBPS : BASE_TICKS_MBPS),
    [speedMbps, peakSeenMbps]
  );

  // Ratio for the gauge needle & active arc
  const ratio = useMemo(() => {
    if (phase === 'ping') {
      return Math.min(1, Math.max(0.04, phaseProgress));
    }
    if (phase === 'idle' || phase === 'error') return 0;
    return valueToRatio(speedMbps, ticks);
  }, [phase, phaseProgress, speedMbps, ticks]);

  const activeEndAngle = START_ANGLE + ratio * SWEEP;
  const tipPos = useMemo(
    () => polarToCartesian(CX, CY, RADIUS, activeEndAngle),
    [activeEndAngle]
  );
  const trackPath = useMemo(() => describeArc(CX, CY, RADIUS, START_ANGLE, END_ANGLE), []);
  const arcLength = (SWEEP / 360) * 2 * Math.PI * RADIUS;
  const dashOffset = arcLength * (1 - ratio);

  // Display value inside the center dial
  const displayNumber = useMemo(() => {
    if (phase === 'ping') {
      return pingMs != null ? formatMs(pingMs) : '—';
    }
    if (phase === 'idle' || phase === 'error') {
      return speedMbps > 0 ? convertSpeed(speedMbps, unit).toFixed(speedMbps >= 100 ? 0 : 1) : '0.0';
    }
    const val = convertSpeed(speedMbps, unit);
    if (val >= 1000) return val.toFixed(0);
    if (val >= 100) return val.toFixed(1);
    return val.toFixed(2);
  }, [phase, pingMs, speedMbps, unit]);

  const displayUnit = phase === 'ping' ? 'ms' : unit;

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Ambient radial glow reacting smoothly to the active phase */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute h-[290px] w-[290px] sm:h-[340px] sm:w-[340px] rounded-full blur-3xl"
        animate={{
          backgroundColor: palette.glow,
          scale: phase === 'download' || phase === 'upload' ? [1, 1.07, 1] : 1,
        }}
        transition={{
          backgroundColor: { duration: 0.5 },
          scale: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
        }}
      />

      {/* Gauge SVG Container */}
      <div className="relative w-full max-w-[420px] aspect-[420/400]">
        <svg viewBox="0 0 420 400" className="h-full w-full overflow-visible">
          <defs>
            <linearGradient id="quantumArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={palette.start} />
              <stop offset="100%" stopColor={palette.end} />
            </linearGradient>
            <filter id="quantumGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle outer segmented decorative ring */}
          <path
            d={describeArc(CX, CY, 186, START_ANGLE, END_ANGLE)}
            fill="none"
            stroke="rgba(148, 163, 184, 0.1)"
            strokeWidth="1.5"
            strokeDasharray="3 8"
          />

          {/* Track background arc */}
          <path
            d={trackPath}
            fill="none"
            stroke="rgba(30, 41, 59, 0.85)"
            strokeWidth="17"
            strokeLinecap="round"
          />

          {/* Inner subtle groove */}
          <path
            d={describeArc(CX, CY, INNER_RADIUS, START_ANGLE, END_ANGLE)}
            fill="none"
            stroke="rgba(148, 163, 184, 0.08)"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Animated active progress arc */}
          <motion.path
            d={trackPath}
            fill="none"
            stroke="url(#quantumArcGrad)"
            strokeWidth="17"
            strokeLinecap="round"
            filter="url(#quantumGlow)"
            strokeDasharray={arcLength}
            initial={false}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ type: 'spring', stiffness: 90, damping: 20, mass: 0.7 }}
          />

          {/* Scale ticks & numeric labels */}
          {ticks.map((tick, idx) => {
            const tickRatio = idx / (ticks.length - 1);
            const angle = START_ANGLE + tickRatio * SWEEP;
            const outer = polarToCartesian(CX, CY, 144, angle);
            const inner = polarToCartesian(CX, CY, 135, angle);
            const labelPos = polarToCartesian(CX, CY, 118, angle);
            const isLit = phase !== 'ping' && tickRatio <= ratio + 0.005 && ratio > 0;
            const displayTick =
              unit === 'MB/s'
                ? tick === 0
                  ? '0'
                  : tick / 8 >= 10
                  ? Math.round(tick / 8)
                  : (tick / 8).toFixed(1)
                : tick >= 1000
                ? `${tick / 1000}G`
                : tick;

            return (
              <g key={`${tick}-${idx}`}>
                <line
                  x1={outer.x}
                  y1={outer.y}
                  x2={inner.x}
                  y2={inner.y}
                  stroke={isLit ? palette.end : 'rgba(148, 163, 184, 0.25)'}
                  strokeWidth={idx % 2 === 0 ? 2.5 : 1.5}
                  strokeLinecap="round"
                />
                <text
                  x={labelPos.x}
                  y={labelPos.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="font-mono text-[10px] font-medium transition-colors duration-300"
                  fill={isLit ? '#f8fafc' : 'rgba(148, 163, 184, 0.55)'}
                >
                  {displayTick}
                </text>
              </g>
            );
          })}

          {/* Animated indicator dot riding along the arc tip */}
          {ratio > 0.005 && (
            <motion.circle
              r="5.5"
              fill="#ffffff"
              filter="url(#quantumGlow)"
              initial={false}
              animate={{ cx: tipPos.x, cy: tipPos.y }}
              transition={{ type: 'spring', stiffness: 120, damping: 18 }}
            />
          )}

          {/* Subtle translucent center disc */}
          <circle
            cx={CX}
            cy={CY}
            r="96"
            fill="rgba(11, 15, 25, 0.58)"
            stroke="rgba(148, 163, 184, 0.08)"
            strokeWidth="1"
          />
        </svg>

        {/* Center HTML Readout Overlay */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-3">
          <span
            className={`mb-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[9.5px] font-semibold tracking-[0.14em] uppercase ${palette.badge}`}
          >
            {(phase === 'ping' || phase === 'download' || phase === 'upload') && (
              <span className="h-1.5 w-1.5 rounded-full bg-current animate-ping" />
            )}
            {isWarmup && (phase === 'download' || phase === 'upload') ? 'WARM-UP' : palette.label}
          </span>

          <div className="font-mono text-[2.35rem] sm:text-[2.75rem] font-bold leading-none tracking-tight text-white tabular-nums drop-shadow-[0_0_24px_rgba(255,255,255,0.12)]">
            {displayNumber}
          </div>

          <div className={`mt-1 text-[11px] font-semibold tracking-wider uppercase ${palette.text}`}>
            {displayUnit}
          </div>

          {statusText && (
            <div className="mt-1.5 max-w-[148px] truncate text-center text-[10.5px] font-medium text-slate-400">
              {statusText}
            </div>
          )}
        </div>

        {/* Action Button anchored cleanly inside the open bottom gap of the arc */}
        <div className="absolute bottom-[3.5%] left-1/2 -translate-x-1/2 flex flex-col items-center">
          {children}
        </div>
      </div>
    </div>
  );
}
