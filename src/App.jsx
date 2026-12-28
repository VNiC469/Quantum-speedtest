import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  CloudRain,
  EyeOff,
  Flame,
  Flower2,
  Gauge,
  Globe,
  Palette,
  RotateCcw,
  Server,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Square,
} from 'lucide-react';
import SpeedGauge from './components/SpeedGauge';
import SpeedSparkline from './components/SpeedSparkline';
import ServerSecurityStrip from './components/ServerSecurityStrip';
import MetricCards from './components/MetricCards';
import QualityBreakdown from './components/QualityBreakdown';
import HistoryPanel from './components/HistoryPanel';
import FaqSection from './components/FaqSection';
import InfoModal from './components/InfoModal';
import AiAssistantWidget from './components/AiAssistantWidget';
import SeasonalBackground, {
  SEASON_MODES,
  detectCurrentSeasonEffect,
  getSeasonLabel,
} from './components/SeasonalBackground';
import { COOL_GRADIENTS } from './utils/themes';
import {
  CDN_CONFIG,
  probeServer,
  runDownloadTest,
  runPingTest,
  runUploadTest,
} from './utils/speedTest';
import {
  SERVER_GROUPS,
  detectUserIsp,
  formatServerWithMode,
  getServerById,
  pickBestServerForRegion,
} from './utils/connectionInfo';
import { formatBytes } from './utils/format';
import { clearHistoryStorage, loadHistory, saveHistoryEntry } from './utils/storage';

const PHASES = [
  { id: 'download', label: 'Download' },
  { id: 'ping', label: 'Ping & Jitter' },
  { id: 'upload', label: 'Upload' },
];

const SEASON_KEY = 'quantum_seasonal_effect_v1';

const SEASON_ICONS = {
  auto: Sparkles,
  snow: Snowflake,
  blossoms: Flower2,
  rain: CloudRain,
  embers: Flame,
  off: EyeOff,
};

export default function App() {
  const [unit, setUnit] = useState('Mbps');
  const [phase, setPhase] = useState('idle'); // idle | download | ping | upload | complete | error
  const [phaseProgress, setPhaseProgress] = useState(0);
  const [isWarmup, setIsWarmup] = useState(false);
  const [statusText, setStatusText] = useState('Ready to measure');
  const [errorMsg, setErrorMsg] = useState(null);

  // Live & final metrics
  const [gaugeSpeedMbps, setGaugeSpeedMbps] = useState(0);
  const [peakSeenMbps, setPeakSeenMbps] = useState(0);
  const [liveBytes, setLiveBytes] = useState(0);

  const [pingMs, setPingMs] = useState(null);
  const [jitterMs, setJitterMs] = useState(null);
  const [pingSamples, setPingSamples] = useState([]);

  const [downloadMbps, setDownloadMbps] = useState(null);
  const [downloadPeakMbps, setDownloadPeakMbps] = useState(null);
  const [downloadSeries, setDownloadSeries] = useState([]);

  const [uploadMbps, setUploadMbps] = useState(null);
  const [uploadPeakMbps, setUploadPeakMbps] = useState(null);
  const [uploadSeries, setUploadSeries] = useState([]);

  const [activeSeries, setActiveSeries] = useState([]);

  // Cloudflare CDN reachability indicator
  const [cdnStatus, setCdnStatus] = useState({ state: 'checking', latencyMs: null });

  // Test history persisted in localStorage
  const [history, setHistory] = useState(() => loadHistory());

  // Rotating cool-color gradient theme (cycles automatically on every new test start)
  const [themeIndex, setThemeIndex] = useState(0);
  const activeTheme = COOL_GRADIENTS[themeIndex];

  // Footer info modal ('about' | 'contact' | 'privacy' | null)
  const [activeModal, setActiveModal] = useState(null);

  // Auto / Manual server selection + auto-detected user ISP/City/Region
  const [serverMode, setServerMode] = useState('auto'); // 'auto' | 'manual'
  const [manualServerId, setManualServerId] = useState('cloudflare');
  const [serverMenuOpen, setServerMenuOpen] = useState(false);
  const serverDropdownRef = useRef(null);
  const [ispInfo, setIspInfo] = useState({ status: 'loading', display: 'Detecting ISP…' });
  const isAutoSelected = serverMode === 'auto';
  const activeServer = isAutoSelected
    ? pickBestServerForRegion(ispInfo)
    : getServerById(manualServerId);
  const activeServerWithMode = formatServerWithMode(activeServer.label, serverMode);

  // Share Info Card modal open state (auto-opens 600ms after each test completes)
  const [shareOpen, setShareOpen] = useState(false);

  // Seasonal background particle effect preference
  const [seasonMode, setSeasonMode] = useState(() => {
    try {
      const saved = localStorage.getItem(SEASON_KEY);
      if (saved && SEASON_MODES.some((s) => s.id === saved)) return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'auto';
  });
  const [seasonMenuOpen, setSeasonMenuOpen] = useState(false);
  const seasonDropdownRef = useRef(null);
  const detectedSeason = detectCurrentSeasonEffect();
  const ActiveSeasonIcon = SEASON_ICONS[seasonMode] || Sparkles;

  const abortRef = useRef(null);
  const shareTimerRef = useRef(null);
  const isRunning = phase === 'download' || phase === 'ping' || phase === 'upload';

  const handleSelectSeason = (nextMode) => {
    setSeasonMode(nextMode);
    setSeasonMenuOpen(false);
    try {
      localStorage.setItem(SEASON_KEY, nextMode);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (!seasonMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (seasonDropdownRef.current && !seasonDropdownRef.current.contains(e.target)) {
        setSeasonMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setSeasonMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [seasonMenuOpen]);

  useEffect(() => {
    if (!serverMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (serverDropdownRef.current && !serverDropdownRef.current.contains(e.target)) {
        setServerMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setServerMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [serverMenuOpen]);

  // Probe Cloudflare CDN reachability & auto-detect user ISP/City/Region once on load
  useEffect(() => {
    let cancelled = false;
    setCdnStatus({ state: 'checking', latencyMs: null });

    probeServer().then((res) => {
      if (cancelled) return;
      if (res.ok) {
        setCdnStatus({ state: 'online', latencyMs: res.latencyMs });
      } else {
        setCdnStatus({ state: 'offline', latencyMs: null, error: res.error });
      }
    });

    detectUserIsp().then((res) => {
      if (cancelled) return;
      setIspInfo({
        status: res.ok ? 'ok' : 'unavailable',
        display: res.display,
        isp: res.isp,
        city: res.city,
        region: res.region,
        country: res.country,
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const stopTest = useCallback(() => {
    if (shareTimerRef.current) {
      clearTimeout(shareTimerRef.current);
      shareTimerRef.current = null;
    }
    abortRef.current?.abort();
    abortRef.current = null;
    setShareOpen(false);
    setPhase('idle');
    setPhaseProgress(0);
    setIsWarmup(false);
    setStatusText('Test cancelled');
  }, []);

  const runFullTest = useCallback(async () => {
    if (isRunning) {
      stopTest();
      return;
    }

    if (shareTimerRef.current) {
      clearTimeout(shareTimerRef.current);
      shareTimerRef.current = null;
    }
    setShareOpen(false);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    // Cycle to the next curated cool-color gradient automatically on every new test
    setThemeIndex((prev) => (prev + 1) % COOL_GRADIENTS.length);

    // Reset state cleanly for the new run
    setErrorMsg(null);
    setGaugeSpeedMbps(0);
    setPeakSeenMbps(0);
    setLiveBytes(0);
    setPingMs(null);
    setJitterMs(null);
    setPingSamples([]);
    setDownloadMbps(null);
    setDownloadPeakMbps(null);
    setDownloadSeries([]);
    setUploadMbps(null);
    setUploadPeakMbps(null);
    setUploadSeries([]);
    setActiveSeries([]);
    setPhaseProgress(0);
    setIsWarmup(false);

    try {
      // Phase 1: Download (First — 4 parallel streams, discarding initial 1s ramp-up)
      setPhase('download');
      setPhaseProgress(0);
      setGaugeSpeedMbps(0);
      setActiveSeries([]);
      setStatusText('Warming up 4 streams...');

      const downloadResult = await runDownloadTest({
        signal: controller.signal,
        onProgress: (p) => {
          setGaugeSpeedMbps(p.currentMbps);
          setPeakSeenMbps((prev) => Math.max(prev, p.currentMbps));
          setDownloadMbps(p.avgMbps);
          setDownloadPeakMbps(p.peakMbps > 0 ? p.peakMbps : null);
          setActiveSeries(p.series);
          setPhaseProgress(p.progress);
          setIsWarmup(p.isWarmup);
          setLiveBytes(p.bytesTransferred);
          setStatusText(
            p.isWarmup
              ? 'Discarding 1s slow-start'
              : `${formatBytes(p.bytesTransferred)} transferred`
          );
        },
      });

      setDownloadMbps(downloadResult.mbps);
      setDownloadPeakMbps(downloadResult.peakMbps);
      setDownloadSeries(downloadResult.series);
      setGaugeSpeedMbps(downloadResult.mbps);
      setActiveSeries([]);
      setIsWarmup(false);

      // Phase 2: Ping & Jitter (Second — 10 sequential minimal requests)
      setPhase('ping');
      setPhaseProgress(0);
      setStatusText('Probe 0 / 10');

      const pingResult = await runPingTest({
        signal: controller.signal,
        onProgress: (p) => {
          setPingMs(p.medianMs);
          setJitterMs(p.jitterMs);
          setPingSamples(p.samples);
          setPhaseProgress(p.progress);
          setStatusText(`Probe ${p.index} / ${p.total}`);
        },
      });

      setPingMs(pingResult.pingMs);
      setJitterMs(pingResult.jitterMs);
      setPingSamples(pingResult.samples);
      setCdnStatus({ state: 'online', latencyMs: Math.round(pingResult.pingMs) });

      // Phase 3: Upload (Third — 4 parallel raw binary XHR streams)
      setPhase('upload');
      setPhaseProgress(0);
      setGaugeSpeedMbps(0);
      setActiveSeries([]);
      setStatusText('Preparing random payload...');

      const uploadResult = await runUploadTest({
        signal: controller.signal,
        onProgress: (p) => {
          setGaugeSpeedMbps(p.currentMbps);
          setPeakSeenMbps((prev) => Math.max(prev, p.currentMbps));
          setUploadMbps(p.avgMbps);
          setUploadPeakMbps(p.peakMbps > 0 ? p.peakMbps : null);
          setActiveSeries(p.series);
          setPhaseProgress(p.progress);
          setIsWarmup(p.isWarmup);
          setLiveBytes(p.bytesTransferred);
          setStatusText(
            p.isWarmup
              ? 'Discarding 1s slow-start'
              : `${formatBytes(p.bytesTransferred)} uploaded`
          );
        },
      });

      setUploadMbps(uploadResult.mbps);
      setUploadPeakMbps(uploadResult.peakMbps);
      setUploadSeries(uploadResult.series);
      setActiveSeries([]);
      setGaugeSpeedMbps(downloadResult.mbps);
      setIsWarmup(false);
      setPhaseProgress(1);
      setPhase('complete');
      setStatusText('Complete · Cloudflare CDN');

      // Persist result in localStorage (last 10)
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        serverLabel: activeServer.label,
        serverMode,
        downloadMbps: downloadResult.mbps,
        uploadMbps: uploadResult.mbps,
        pingMs: pingResult.pingMs,
        jitterMs: pingResult.jitterMs,
      };
      setHistory(saveHistoryEntry(entry));

      // Auto-open the Share Info Card modal after a brief 600ms pause so users see the completed gauge
      shareTimerRef.current = setTimeout(() => {
        shareTimerRef.current = null;
        setShareOpen(true);
      }, 600);
    } catch (err) {
      if (err?.name === 'AbortError' || controller.signal.aborted) {
        return;
      }
      setPhase('error');
      setIsWarmup(false);
      setPhaseProgress(0);
      const message = err?.message || 'Speed test encountered a network error.';
      setErrorMsg(message);
      setStatusText('Connection error');
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  }, [isRunning, stopTest, activeServer.label, serverMode]);

  // Cleanup active streams and pending timers on unmount
  useEffect(() => {
    return () => {
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  const handleChangeServerFromModal = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      setServerMenuOpen(true);
      serverDropdownRef.current?.querySelector('button[aria-haspopup="listbox"]')?.focus();
    }, 180);
  }, []);

  const handleClearHistory = () => {
    setHistory(clearHistoryStorage());
  };

  const getStepStatus = (stepId) => {
    const order = ['download', 'ping', 'upload'];
    const currentIdx = order.indexOf(phase);
    const stepIdx = order.indexOf(stepId);
    if (phase === 'complete') return 'done';
    if (currentIdx === -1) return 'pending';
    if (stepIdx < currentIdx) return 'done';
    if (stepIdx === currentIdx) return 'active';
    return 'pending';
  };

  return (
    <div className="relative min-h-screen bg-[#0B0F19] bg-grid-subtle text-slate-100">
      {/* Lightweight toggleable seasonal particle canvas behind UI */}
      <SeasonalBackground mode={seasonMode} />

      {/* Subtle top ambient gradient vignette syncing with active theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[460px] transition-all duration-700"
        style={{ background: activeTheme.vignette }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 sm:px-6 lg:px-8 py-5 sm:py-7 gap-6">
        {/* Header Bar */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-500"
              style={{
                background: `linear-gradient(135deg, ${activeTheme.fillPrimary}, ${activeTheme.fillSecondary})`,
                borderColor: `${activeTheme.primary}55`,
                boxShadow: `0 0 26px ${activeTheme.glowPrimary}`,
              }}
            >
              <Gauge className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1
                  className="text-lg font-extrabold tracking-[0.14em] uppercase bg-clip-text text-transparent transition-all duration-500"
                  style={{
                    backgroundImage: `linear-gradient(90deg, #ffffff 0%, ${activeTheme.primary} 55%, ${activeTheme.secondary} 100%)`,
                  }}
                >
                  Quantum
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-700/80 bg-slate-900/70 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      cdnStatus.state === 'online'
                        ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                        : cdnStatus.state === 'checking'
                        ? 'bg-amber-400 animate-pulse'
                        : 'bg-rose-400'
                    }`}
                  />
                  {cdnStatus.state === 'online'
                    ? `${cdnStatus.latencyMs} ms`
                    : cdnStatus.state === 'checking'
                    ? 'Checking'
                    : 'Offline'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Real-time internet bandwidth &amp; latency diagnostics
              </p>
            </div>
          </div>

          {/* Right Controls: Server Selector + Seasonal Picker + Gradient Pill + Unit Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Auto / Manual Toggle + Full Data Server Dropdown */}
            <div className="relative flex items-center rounded-xl border border-slate-800/90 bg-slate-900/85 p-0.5" ref={serverDropdownRef}>
              <div
                role="group"
                aria-label="Server selection mode"
                className="flex items-center border-r border-slate-800/90 pr-0.5 mr-0.5"
              >
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => setServerMode('auto')}
                  className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold transition ${
                    isAutoSelected
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  } ${isRunning ? 'cursor-not-allowed opacity-60' : ''}`}
                >
                  Auto
                </button>
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => {
                    if (isAutoSelected) setManualServerId(activeServer.id);
                    setServerMode('manual');
                  }}
                  className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold transition ${
                    !isAutoSelected
                      ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/35'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  } ${isRunning ? 'cursor-not-allowed opacity-60' : ''}`}
                >
                  Manual
                </button>
              </div>

              <button
                type="button"
                disabled={isRunning}
                onClick={() => setServerMenuOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={serverMenuOpen}
                aria-label="Select data server"
                title={
                  isAutoSelected
                    ? `Auto-selected (Best for your region): ${activeServer.label}`
                    : `Manual: ${activeServer.label}`
                }
                className={`inline-flex max-w-[168px] items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-slate-800/70 hover:text-white ${
                  isRunning ? 'cursor-not-allowed opacity-60' : ''
                }`}
              >
                <Server className="h-3.5 w-3.5 shrink-0" style={{ color: activeTheme.primary }} />
                <span className="truncate">{activeServer.short}</span>
                <ChevronDown
                  className={`h-3 w-3 shrink-0 text-slate-400 transition-transform duration-150 ${
                    serverMenuOpen ? 'rotate-180 text-white' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {serverMenuOpen && (
                  <motion.ul
                    role="listbox"
                    aria-label="Available data servers"
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    style={{
                      borderColor: `${activeTheme.primary}40`,
                      boxShadow: `0 18px 40px rgba(0,0,0,0.65), 0 0 22px ${activeTheme.glowSecondary}`,
                    }}
                    className="absolute left-0 sm:left-auto sm:right-0 top-full z-40 mt-2 w-[300px] max-h-[380px] overflow-y-auto rounded-xl border bg-[#0d1322]/95 p-1 backdrop-blur-xl"
                  >
                    {SERVER_GROUPS.map((group, gIdx) => (
                      <li
                        key={group.id}
                        role="group"
                        aria-label={group.label}
                        className={gIdx > 0 ? 'mt-1.5 border-t border-slate-800/80 pt-1.5' : ''}
                      >
                        <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {group.label}
                        </div>
                        <ul className="space-y-0.5">
                          {group.servers.map((srv) => {
                            const isSelected = srv.id === activeServer.id;
                            const isAutoMatch = isAutoSelected && isSelected;
                            return (
                              <li key={srv.id} role="option" aria-selected={isSelected}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setManualServerId(srv.id);
                                    setServerMode('manual');
                                    setServerMenuOpen(false);
                                  }}
                                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] transition ${
                                    isSelected
                                      ? 'bg-slate-800/90 font-semibold text-white'
                                      : 'text-slate-300 hover:bg-slate-800/55 hover:text-white'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <span className="truncate">{srv.label}</span>
                                      {isAutoMatch && (
                                        <span className="shrink-0 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-1.5 py-[1px] text-[9px] font-semibold text-cyan-300">
                                          Auto
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[10px] font-normal text-slate-500">
                                      {srv.id === 'local'
                                        ? 'Requires local Express /api server'
                                        : srv.region}
                                    </div>
                                  </div>
                                  {isSelected && (
                                    <Check
                                      className="h-3.5 w-3.5 shrink-0"
                                      style={{ color: activeTheme.primary }}
                                    />
                                  )}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </li>
                    ))}
                    <li className="mt-1.5 border-t border-slate-800/80 px-2.5 py-1.5 text-[10px] text-slate-500">
                      Real throughput measured via Cloudflare global CDN edge
                    </li>
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>

            {/* Compact Seasonal Background Switcher */}
            <div className="relative" ref={seasonDropdownRef}>
              <button
                type="button"
                onClick={() => setSeasonMenuOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={seasonMenuOpen}
                aria-label="Seasonal background effect"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800/90 bg-slate-900/85 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
              >
                <ActiveSeasonIcon className="h-3.5 w-3.5" style={{ color: activeTheme.primary }} />
                <span>
                  {seasonMode === 'auto'
                    ? `Auto (${getSeasonLabel(detectedSeason)})`
                    : getSeasonLabel(seasonMode)}
                </span>
                <ChevronDown
                  className={`h-3 w-3 text-slate-400 transition-transform duration-150 ${
                    seasonMenuOpen ? 'rotate-180 text-white' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {seasonMenuOpen && (
                  <motion.ul
                    role="listbox"
                    aria-label="Select seasonal background effect"
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    style={{
                      borderColor: `${activeTheme.primary}40`,
                      boxShadow: `0 18px 40px rgba(0,0,0,0.65), 0 0 22px ${activeTheme.glowSecondary}`,
                    }}
                    className="absolute left-0 sm:left-auto sm:right-0 top-full z-40 mt-1.5 w-40 overflow-hidden rounded-xl border bg-[#0d1322]/95 p-1 backdrop-blur-xl"
                  >
                    {SEASON_MODES.map((opt) => {
                      const OptIcon = SEASON_ICONS[opt.id] || Sparkles;
                      const isSelected = opt.id === seasonMode;
                      const label =
                        opt.id === 'auto'
                          ? `Auto (${getSeasonLabel(detectedSeason)})`
                          : opt.label;
                      return (
                        <li key={opt.id} role="option" aria-selected={isSelected}>
                          <button
                            type="button"
                            onClick={() => handleSelectSeason(opt.id)}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] transition ${
                              isSelected
                                ? 'bg-slate-800/90 font-semibold text-white'
                                : 'text-slate-300 hover:bg-slate-800/55 hover:text-white'
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <OptIcon
                                className="h-3.5 w-3.5 shrink-0"
                                style={{ color: isSelected ? activeTheme.primary : '#94a3b8' }}
                              />
                              <span className="truncate">{label}</span>
                            </span>
                            {isSelected && (
                              <Check
                                className="h-3.5 w-3.5 shrink-0"
                                style={{ color: activeTheme.primary }}
                              />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800/90 bg-slate-900/85 px-3 py-1.5 text-[11px] font-medium text-slate-300">
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${activeTheme.primary}, ${activeTheme.secondary})`,
                  boxShadow: `0 0 8px ${activeTheme.primary}`,
                }}
              />
              <Palette className="h-3 w-3 text-slate-400" />
              <span>{activeTheme.name}</span>
            </span>

            {/* Unit Toggle (Mbps <-> MB/s) */}
            <div
              role="group"
              aria-label="Speed unit"
              className="inline-flex items-center rounded-xl bg-slate-900/85 p-1 border border-slate-800/90"
            >
              {['Mbps', 'MB/s'].map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-semibold transition ${
                    unit === u
                      ? 'bg-slate-700/90 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Endpoint Info / Error Banner */}
        <AnimatePresence mode="wait">
          {errorMsg ? (
            <motion.div
              key="error-banner"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-center gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </motion.div>
          ) : (
            <motion.div
              key="cdn-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-400"
            >
              <div className="flex items-center gap-2">
                <Globe className="h-3.5 w-3.5" style={{ color: activeTheme.primary }} />
                <span>
                  Server:{' '}
                  <strong className="font-semibold text-slate-200">
                    {activeServer.label}
                  </strong>
                  {isAutoSelected && (
                    <span className="ml-1.5 inline-flex items-center rounded-full border border-cyan-400/30 bg-cyan-500/10 px-1.5 py-[1px] text-[9.5px] font-medium text-cyan-300">
                      Auto-selected (Best for your region)
                    </span>
                  )}
                </span>
              </div>
              <span className="font-mono text-slate-500">
                Download → Ping &amp; Jitter → Upload · {CDN_CONFIG.streams} streams · 1s ramp-up discarded
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Center Stage: Gauge + Action Button + Phase Stepper */}
        <main className="flex flex-col items-center gap-5 sm:gap-6">
          <div className="w-full flex flex-col items-center">
            <SpeedGauge
              phase={phase}
              speedMbps={gaugeSpeedMbps}
              peakSeenMbps={peakSeenMbps}
              pingMs={pingMs}
              unit={unit}
              phaseProgress={phaseProgress}
              isWarmup={isWarmup}
              statusText={statusText}
              theme={activeTheme}
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={runFullTest}
                aria-label={
                  isRunning
                    ? 'Stop speed test'
                    : phase === 'complete'
                    ? 'Test again'
                    : 'Start speed test'
                }
                style={
                  isRunning
                    ? undefined
                    : {
                        background: `linear-gradient(135deg, ${activeTheme.primary}, ${activeTheme.secondary})`,
                        boxShadow: `0 0 32px ${activeTheme.glowPrimary}`,
                      }
                }
                className={`group relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 py-2.5 text-xs sm:text-[13px] font-bold tracking-wider uppercase transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  isRunning
                    ? 'border border-rose-400/50 bg-rose-500/20 text-rose-200 shadow-[0_0_24px_rgba(244,63,94,0.28)] hover:bg-rose-500/30'
                    : 'border border-white/25 text-slate-950 hover:brightness-110'
                }`}
              >
                {isRunning ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current shrink-0" />
                    <span>Stop</span>
                  </>
                ) : phase === 'complete' ? (
                  <>
                    <RotateCcw className="h-3.5 w-3.5 stroke-[2.5] shrink-0" />
                    <span>Test Again</span>
                  </>
                ) : (
                  <span className="px-4 text-sm sm:text-base font-extrabold tracking-[0.2em]">GO</span>
                )}
              </motion.button>
            </SpeedGauge>

            {/* 3-Step Phase Progress Indicator (Download -> Ping & Jitter -> Upload) */}
            <div className="mt-1 grid w-full max-w-md grid-cols-3 gap-2.5">
              {PHASES.map((step) => {
                const status = getStepStatus(step.id);
                const fillPct =
                  status === 'done'
                    ? 100
                    : status === 'active'
                    ? Math.round(phaseProgress * 100)
                    : 0;

                return (
                  <div key={step.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span
                        className={`font-medium transition-colors ${
                          status === 'active'
                            ? 'text-white'
                            : status === 'done'
                            ? 'text-emerald-300'
                            : 'text-slate-500'
                        }`}
                      >
                        {step.label}
                      </span>
                      {status === 'done' && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                      {status === 'active' && (
                        <span className="font-mono text-[10px] text-slate-300 tabular-nums">
                          {fillPct}%
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                      <motion.div
                        className="h-full rounded-full"
                        style={{
                          background: `linear-gradient(90deg, ${activeTheme.primary}, ${activeTheme.secondary})`,
                          boxShadow: status === 'active' ? `0 0 10px ${activeTheme.primary}` : 'none',
                        }}
                        initial={false}
                        animate={{ width: `${fillPct}%` }}
                        transition={{ ease: 'easeOut', duration: 0.15 }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Server & Connection Security Status Strip */}
          <ServerSecurityStrip
            activeServer={activeServer}
            isAutoSelected={isAutoSelected}
            ispInfo={ispInfo}
            theme={activeTheme}
          />

          {/* Summary Cards */}
          <MetricCards
            phase={phase}
            unit={unit}
            downloadMbps={downloadMbps}
            downloadPeakMbps={downloadPeakMbps}
            uploadMbps={uploadMbps}
            uploadPeakMbps={uploadPeakMbps}
            pingMs={pingMs}
            jitterMs={jitterMs}
          />

          {/* Connection Quality Breakdown (hidden until Upload completes) */}
          <AnimatePresence>
            {phase === 'complete' && (
              <QualityBreakdown
                downloadMbps={downloadMbps}
                uploadMbps={uploadMbps}
                pingMs={pingMs}
                jitterMs={jitterMs}
                unit={unit}
                theme={activeTheme}
                activeServerLabel={activeServerWithMode}
                ispInfo={ispInfo}
                shareOpen={shareOpen}
                onShareOpenChange={setShareOpen}
                onTestAgain={runFullTest}
                onChangeServer={handleChangeServerFromModal}
              />
            )}
          </AnimatePresence>

          {/* Real-Time Dual-Line Sparkline / Stability Area Chart */}
          <SpeedSparkline
            phase={phase}
            activeSeries={activeSeries}
            downloadSeries={downloadSeries}
            uploadSeries={uploadSeries}
            pingSamples={pingSamples}
            unit={unit}
            warmupSec={CDN_CONFIG.warmupMs / 1000}
            durationSec={CDN_CONFIG.durationMs / 1000}
            theme={activeTheme}
          />

          {/* Test History */}
          <HistoryPanel
            history={history}
            unit={unit}
            onClear={handleClearHistory}
          />

          {/* Internet Speed Guide & FAQ */}
          <FaqSection theme={activeTheme} />
        </main>

        {/* Footer Branding, Legal Links & Accuracy Notes */}
        <footer className="mt-auto flex flex-col gap-3 pt-4 pb-5 text-[11px] text-slate-500 border-t border-slate-800/60">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span
                className="font-bold tracking-[0.12em] uppercase bg-clip-text text-transparent"
                style={{
                  backgroundImage: `linear-gradient(90deg, ${activeTheme.primary}, ${activeTheme.secondary})`,
                }}
              >
                Quantum
              </span>
              <span className="text-slate-700">·</span>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500/80" />
              <span>
                Frontend-only · Direct Cloudflare CDN streams · Uncompressible random uploads
              </span>
            </div>

            <nav aria-label="Footer links" className="flex items-center gap-4 text-slate-400">
              <button
                type="button"
                onClick={() => setActiveModal('about')}
                className="transition hover:text-white"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('contact')}
                className="transition hover:text-white"
              >
                Contact
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('privacy')}
                className="transition hover:text-white"
              >
                Privacy Policy
              </button>
            </nav>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-1 text-[10.5px] text-slate-500">
            <span>© {new Date().getFullYear()} Quantum. Free internet speed test.</span>
            <span className="font-mono text-slate-500">
              {isRunning && liveBytes > 0
                ? `Active transfer: ${formatBytes(liveBytes)}`
                : 'History stored locally in browser'}
            </span>
          </div>
        </footer>
      </div>

      {/* Footer Info Modals (About, Contact, Privacy Policy) */}
      <InfoModal
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        theme={activeTheme}
      />

      {/* Floating BYOK Gemini Quantum AI Assistant */}
      <AiAssistantWidget
        downloadMbps={downloadMbps}
        uploadMbps={uploadMbps}
        pingMs={pingMs}
        jitterMs={jitterMs}
        unit={unit}
        activeServerLabel={activeServer.label}
        serverMode={serverMode}
        ispInfo={ispInfo}
        theme={activeTheme}
      />
    </div>
  );
}
