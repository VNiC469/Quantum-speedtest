import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bot,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Send,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { computeQualityBreakdown } from '../utils/qualityScore';
import { getSecurityInfo } from '../utils/connectionInfo';
import { formatMs, formatSpeed } from '../utils/format';
import {
  GEMINI_MODEL_OPTIONS,
  askGemini,
  buildDiagnosticsSystemPrompt,
  getFallbackNoKeyReply,
  loadGeminiSettings,
  resolveModelId,
  saveGeminiSettings,
} from '../utils/geminiClient';
import { COOL_GRADIENTS } from '../utils/themes';

const QUICK_PROMPTS = [
  'Why is my ping high?',
  'Is my speed good for 4K streaming?',
  'How do I fix bufferbloat?',
];

export default function AiAssistantWidget({
  downloadMbps,
  uploadMbps,
  pingMs,
  jitterMs,
  unit = 'Mbps',
  activeServerLabel = 'Cloudflare CDN — Global Edge',
  serverMode = 'auto',
  ispInfo = null,
  theme = COOL_GRADIENTS[0],
}) {
  const [open, setOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const initial = useMemo(() => loadGeminiSettings(), []);
  const [apiKey, setApiKey] = useState(initial.apiKey);
  const [modelOption, setModelOption] = useState(initial.modelOption);
  const [customModel, setCustomModel] = useState(initial.customModel);
  const [draftKey, setDraftKey] = useState(initial.apiKey);
  const [draftModelOption, setDraftModelOption] = useState(initial.modelOption);
  const [draftCustomModel, setDraftCustomModel] = useState(initial.customModel);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const scrollEndRef = useRef(null);
  const inputRef = useRef(null);

  const activeModel = resolveModelId(modelOption, customModel);
  const hasKey = apiKey.trim().length > 0;
  const hasResult =
    Number.isFinite(downloadMbps) &&
    Number.isFinite(uploadMbps) &&
    Number.isFinite(pingMs);

  const securityInfo = useMemo(() => getSecurityInfo(), []);
  const qualityItems = useMemo(
    () =>
      hasResult
        ? computeQualityBreakdown({ downloadMbps, uploadMbps, pingMs, jitterMs })
        : [],
    [hasResult, downloadMbps, uploadMbps, pingMs, jitterMs]
  );

  useEffect(() => {
    if (!open) return;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        if (showSettings) setShowSettings(false);
        else setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, showSettings]);

  const handleOpenSettings = () => {
    if (!showSettings) {
      setDraftKey(apiKey);
      setDraftModelOption(modelOption);
      setDraftCustomModel(customModel);
      setSettingsSaved(false);
    }
    setShowSettings((prev) => !prev);
  };

  const handleSaveSettings = (e) => {
    e?.preventDefault();
    const cleanedKey = draftKey.trim();
    const cleanedCustom = draftCustomModel.trim();
    setApiKey(cleanedKey);
    setModelOption(draftModelOption);
    setCustomModel(cleanedCustom);
    saveGeminiSettings({
      apiKey: cleanedKey,
      modelOption: draftModelOption,
      customModel: cleanedCustom,
    });
    setSettingsSaved(true);
    setTimeout(() => {
      setSettingsSaved(false);
      setShowSettings(false);
    }, 650);
  };

  const handleClearKey = () => {
    setDraftKey('');
    setApiKey('');
    saveGeminiSettings({
      apiKey: '',
      modelOption,
      customModel,
    });
  };

  const sendMessage = async (rawText) => {
    const trimmed = (rawText ?? input).trim();
    if (!trimmed || loading) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setInput('');
    setMessages((prev) => [...prev, userMsg]);

    if (!hasKey) {
      const reply = getFallbackNoKeyReply({
        hasResult,
        downloadMbps,
        uploadMbps,
        pingMs,
        jitterMs,
        unit,
      });
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'model', text: reply, isNotice: true },
      ]);
      return;
    }

    setLoading(true);
    try {
      const systemPrompt = buildDiagnosticsSystemPrompt({
        hasResult,
        downloadMbps,
        uploadMbps,
        pingMs,
        jitterMs,
        unit,
        serverLabel: activeServerLabel,
        serverMode,
        ispDisplay: ispInfo?.display,
        securityLabel: securityInfo.securityShort,
        qualityItems,
      });

      const answer = await askGemini({
        apiKey,
        model: activeModel,
        systemPrompt,
        history: messages.filter((m) => !m.isError && !m.isNotice),
        userMessage: trimmed,
      });

      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'model', text: answer },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'model',
          text: err?.message || 'Unable to reach Gemini API.',
          isError: true,
          errorKind: err?.kind || 'api',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <>
      {/* Floating Quantum AI Chat Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close Quantum AI Assistant' : 'Open Quantum AI Assistant'}
        aria-expanded={open}
        style={{
          background: 'linear-gradient(135deg, #22d3ee 0%, #6366f1 55%, #a855f7 100%)',
          boxShadow: '0 8px 30px rgba(34, 211, 238, 0.35), 0 0 24px rgba(168, 85, 247, 0.32)',
        }}
        className="fixed bottom-5 right-5 z-40 flex h-12 items-center gap-2 rounded-full border border-white/25 px-4 text-xs sm:text-[13px] font-bold text-slate-950 transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
      >
        {open ? (
          <>
            <X className="h-4 w-4 stroke-[2.4]" />
            <span className="hidden sm:inline">Close AI</span>
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4 stroke-[2.3]" />
            <span>Quantum AI</span>
            <span
              title={hasKey ? `Ready (${activeModel})` : 'Add API key in Settings'}
              className={`h-2 w-2 rounded-full border border-slate-950/60 ${
                hasKey ? 'bg-emerald-300' : 'bg-amber-300'
              }`}
            />
          </>
        )}
      </motion.button>

      {/* Glassmorphic Chat Drawer */}
      <AnimatePresence>
        {open && (
          <motion.aside
            role="dialog"
            aria-label="Quantum AI Assistant"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            style={{
              borderColor: `${theme.primary}45`,
              boxShadow: `0 24px 64px rgba(0, 0, 0, 0.72), 0 0 34px ${theme.glowSecondary}`,
            }}
            className="fixed bottom-20 right-3 left-3 sm:left-auto sm:right-5 z-40 flex sm:w-[390px] max-h-[min(560px,calc(100vh-6.5rem))] flex-col overflow-hidden rounded-2xl border bg-[#0b1020]/95 backdrop-blur-xl"
          >
            {/* Top gradient accent bar */}
            <div
              aria-hidden="true"
              className="h-[2px] w-full shrink-0"
              style={{
                background: 'linear-gradient(90deg, #22d3ee, #6366f1, #a855f7)',
              }}
            />

            {/* Header */}
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-800/80 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                  style={{
                    background: 'linear-gradient(135deg, rgba(34,211,238,0.2), rgba(168,85,247,0.22))',
                    borderColor: 'rgba(129, 140, 248, 0.45)',
                  }}
                >
                  <Bot className="h-4 w-4 text-cyan-300" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate text-xs sm:text-[13px] font-bold text-white">
                      Quantum AI Assistant
                    </h2>
                  </div>
                  <div className="truncate font-mono text-[10px] text-slate-400">
                    {hasKey ? `Gemini · ${activeModel}` : 'BYOK · No API key set'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {messages.length > 0 && !showSettings && (
                  <button
                    type="button"
                    onClick={() => setMessages([])}
                    title="Clear conversation"
                    aria-label="Clear conversation"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-slate-400 transition hover:border-slate-700 hover:bg-slate-800/80 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleOpenSettings}
                  title="Gemini API key & model settings"
                  aria-label="Gemini API settings"
                  aria-expanded={showSettings}
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                    showSettings
                      ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700/70 bg-slate-800/60 text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  <Settings className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close chat panel"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-800/60 text-slate-300 transition hover:border-slate-600 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Settings Drawer (BYOK API Key + Plan/Model Selector) */}
            <AnimatePresence initial={false}>
              {showSettings && (
                <motion.form
                  onSubmit={handleSaveSettings}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden border-b border-slate-800/80 bg-slate-950/75 shrink-0"
                >
                  <div className="p-4 space-y-3 text-xs">
                    <div>
                      <label
                        htmlFor="quantum-gemini-key"
                        className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-200"
                      >
                        <KeyRound className="h-3.5 w-3.5 text-cyan-400" />
                        <span>Your Gemini API Key</span>
                      </label>
                      <div className="relative">
                        <input
                          id="quantum-gemini-key"
                          type={showKey ? 'text' : 'password'}
                          value={draftKey}
                          onChange={(e) => setDraftKey(e.target.value)}
                          placeholder="AIza..."
                          autoComplete="off"
                          className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 py-2 pl-3 pr-9 font-mono text-[11.5px] text-white placeholder:text-slate-500 focus:border-cyan-400/70 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowKey((prev) => !prev)}
                          aria-label={showKey ? 'Hide API key' : 'Show API key'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                        >
                          {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                      <p className="mt-1.5 text-[10.5px] text-slate-400 leading-snug">
                        Stored only in your browser&apos;s <code className="font-mono text-slate-300">localStorage</code> (never sent to our servers). Get a key at{' '}
                        <a
                          href="https://aistudio.google.com/app/apikey"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-cyan-300 underline decoration-cyan-400/40 hover:text-cyan-200"
                        >
                          <span>aistudio.google.com</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                        .
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="quantum-gemini-model"
                        className="mb-1 block text-[11px] font-semibold text-slate-200"
                      >
                        Gemini Model (Match Your Plan)
                      </label>
                      <select
                        id="quantum-gemini-model"
                        value={draftModelOption}
                        onChange={(e) => setDraftModelOption(e.target.value)}
                        className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-[11.5px] text-white focus:border-cyan-400/70 focus:outline-none"
                      >
                        {GEMINI_MODEL_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id} className="bg-[#0d1322] text-white">
                            {opt.label} ({opt.tier})
                          </option>
                        ))}
                      </select>

                      {draftModelOption === 'custom' && (
                        <input
                          type="text"
                          value={draftCustomModel}
                          onChange={(e) => setDraftCustomModel(e.target.value)}
                          placeholder="e.g. gemini-2.5-flash"
                          className="mt-2 w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 font-mono text-[11.5px] text-white placeholder:text-slate-500 focus:border-cyan-400/70 focus:outline-none"
                        />
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      {hasKey ? (
                        <button
                          type="button"
                          onClick={handleClearKey}
                          className="text-[11px] font-medium text-rose-300/90 hover:text-rose-200 transition"
                        >
                          Remove key
                        </button>
                      ) : (
                        <span />
                      )}
                      <button
                        type="submit"
                        style={{
                          background: 'linear-gradient(135deg, #22d3ee, #6366f1)',
                        }}
                        className="rounded-lg px-3.5 py-1.5 text-[11.5px] font-bold text-slate-950 transition hover:brightness-110"
                      >
                        {settingsSaved ? 'Saved!' : 'Save Settings'}
                      </button>
                    </div>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Live Speed Test Context Pill */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/70 bg-slate-900/50 px-4 py-1.5 text-[10.5px] shrink-0">
              {hasResult ? (
                <span className="truncate font-mono text-cyan-300/90">
                  Context: {formatSpeed(downloadMbps, unit)}/{formatSpeed(uploadMbps, unit)} {unit} · {formatMs(pingMs)} ms
                </span>
              ) : (
                <span className="truncate text-slate-400">
                  Run a speed test for tailored diagnostics
                </span>
              )}
              {!hasKey && !showSettings && (
                <button
                  type="button"
                  onClick={handleOpenSettings}
                  className="shrink-0 font-semibold text-amber-300 hover:text-amber-200 transition"
                >
                  Add key
                </button>
              )}
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[200px]">
              {messages.length === 0 ? (
                <div className="space-y-3 py-2">
                  <p className="text-xs leading-relaxed text-slate-300">
                    Ask me anything about your internet speed, latency, Wi-Fi setup, or streaming quality.
                    {hasResult && ' I already have your latest Quantum test results loaded.'}
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="rounded-xl border border-slate-800 bg-slate-900/65 px-3 py-2 text-left text-[11.5px] text-slate-200 transition hover:border-cyan-400/45 hover:bg-slate-800/75 hover:text-white"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap break-words ${
                        msg.role === 'user'
                          ? 'bg-gradient-to-br from-cyan-500/25 to-indigo-500/30 border border-cyan-400/35 text-white'
                          : msg.isError
                          ? 'bg-amber-500/12 border border-amber-400/35 text-amber-200'
                          : msg.isNotice
                          ? 'bg-slate-800/80 border border-slate-700/80 text-slate-200'
                          : 'bg-slate-900/85 border border-slate-800/90 text-slate-200'
                      }`}
                    >
                      {msg.isError && (
                        <div className="mb-1 flex items-center gap-1.5 font-semibold text-amber-300 text-[11px]">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {msg.errorKind === 'quota' ? 'Plan Rate Limit Reached' : 'Assistant Notice'}
                          </span>
                        </div>
                      )}
                      <div>{msg.text}</div>
                      {(msg.isError || msg.isNotice) && (
                        <button
                          type="button"
                          onClick={() => setShowSettings(true)}
                          className="mt-2 inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-[10.5px] font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                        >
                          <Settings className="h-3 w-3" />
                          <span>Open Settings</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}

              {loading && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/85 px-3.5 py-2.5 text-xs text-slate-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                    <span>Thinking with {activeModel}…</span>
                  </div>
                </div>
              )}
              <div ref={scrollEndRef} />
            </div>

            {/* Message Input */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-slate-800/80 bg-slate-950/60 p-3 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your speed, ping, or Wi-Fi…"
                className="flex-1 min-w-0 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400/65 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="Send message"
                style={{
                  background: 'linear-gradient(135deg, #22d3ee, #6366f1)',
                }}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-950 transition hover:brightness-110 disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
