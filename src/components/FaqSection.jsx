import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ChevronDown, Gauge, Radio, Wifi } from 'lucide-react';
import { COOL_GRADIENTS } from '../utils/themes';

const SPEED_TIERS = [
  { activity: 'Web Browsing & Social', down: '5–25 Mbps', up: '2–5 Mbps', ping: '< 75 ms' },
  { activity: 'HD / 4K HDR Streaming', down: '25–50+ Mbps', up: '3+ Mbps', ping: 'Any stable' },
  { activity: 'Online Gaming (FPS / MOBA)', down: '15–25 Mbps', up: '3–5 Mbps', ping: '< 30 ms' },
  { activity: 'HD Video Calling & Screen Share', down: '10–25 Mbps', up: '5–15 Mbps', ping: '< 50 ms' },
];

const FAQ_ITEMS = [
  {
    id: 'good-speeds',
    icon: Gauge,
    question: 'What is a good Download & Upload speed?',
    content: (
      <div className="space-y-3 text-xs leading-relaxed text-slate-300">
        <p>
          The ideal internet speed depends on how many devices are online and what you do at the
          same time. Download speed determines how quickly pages, streams, and files arrive;
          upload speed controls video calls, backups, and live streaming.
        </p>
        <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-slate-950/50">
          <table className="w-full text-left text-[11.5px]">
            <thead>
              <tr className="border-b border-slate-800/80 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="py-2 px-3.5">Activity</th>
                <th className="py-2 px-3">Download</th>
                <th className="py-2 px-3">Upload</th>
                <th className="py-2 px-3.5">Target Ping</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums">
              {SPEED_TIERS.map((row) => (
                <tr key={row.activity}>
                  <td className="py-2 px-3.5 font-sans font-medium text-slate-200">
                    {row.activity}
                  </td>
                  <td className="py-2 px-3 text-cyan-300">{row.down}</td>
                  <td className="py-2 px-3 text-indigo-300">{row.up}</td>
                  <td className="py-2 px-3.5 text-emerald-300">{row.ping}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-slate-400">
          For households with multiple simultaneous 4K streams, gaming consoles, and remote work
          calls, <strong className="text-slate-200">100+ Mbps download</strong> and{' '}
          <strong className="text-slate-200">20+ Mbps upload</strong> provide comfortable headroom.
        </p>
      </div>
    ),
  },
  {
    id: 'ping-jitter',
    icon: Radio,
    question: 'What are Ping and Jitter, and why do they matter?',
    content: (
      <div className="space-y-2.5 text-xs leading-relaxed text-slate-300">
        <p>
          <strong className="text-amber-300">Ping (Latency)</strong> is the round-trip time in
          milliseconds (<code className="font-mono text-slate-200">ms</code>) for a tiny packet of
          data to travel from your device to the test server and back. Lower ping means faster
          reactions in online games, instant page initiation, and natural back-and-forth on calls.
          Under <strong className="text-emerald-300">20 ms</strong> is excellent,{' '}
          <strong className="text-cyan-300">20–50 ms</strong> is good, and above{' '}
          <strong className="text-rose-300">100 ms</strong> feels noticeably sluggish.
        </p>
        <p>
          <strong className="text-emerald-300">Jitter</strong> measures how much your ping varies
          from one probe to the next. Even with a low average ping, high jitter (above{' '}
          <strong className="text-amber-300">20–30 ms</strong>) causes rubber-banding in games,
          robotic audio on Zoom/Meet calls, and unpredictable buffering in live streams.
        </p>
        <p className="text-slate-400">
          Quantum sends 10 sequential minimal requests (after a warm-up probe) and reports the{' '}
          <strong className="text-slate-200">median Ping</strong> and{' '}
          <strong className="text-slate-200">average consecutive deviation (Jitter)</strong> so a
          single fluke spike doesn&apos;t distort your score.
        </p>
      </div>
    ),
  },
  {
    id: 'improve-wifi',
    icon: Wifi,
    question: 'How to improve slow Wi-Fi or high ping',
    content: (
      <ul className="space-y-2 text-xs leading-relaxed text-slate-300 list-disc pl-5 marker:text-cyan-400">
        <li>
          <strong className="text-slate-100">Switch to 5 GHz or 6 GHz Wi-Fi:</strong> Older 2.4 GHz
          bands travel farther but suffer heavy interference and lower speeds. If close to your
          router, 5 GHz / Wi-Fi 6 offers far lower jitter and higher throughput.
        </li>
        <li>
          <strong className="text-slate-100">Use Ethernet for gaming &amp; calls:</strong> A direct
          Cat6 cable eliminates wireless packet retries and typically cuts both ping and jitter
          dramatically.
        </li>
        <li>
          <strong className="text-slate-100">Pause background downloads &amp; cloud syncs:</strong>{' '}
          Game updates, OS patches, 4K streams, and photo backups saturate bandwidth and trigger
          bufferbloat that spikes latency.
        </li>
        <li>
          <strong className="text-slate-100">Reposition &amp; restart your router:</strong> Keep the
          router elevated, open, and away from thick concrete walls, microwaves, or metal cabinets.
          A quick reboot clears stale memory and often restores full speed.
        </li>
        <li>
          <strong className="text-slate-100">Retest closer to the router:</strong> Comparing a test
          next to your router against your desk instantly reveals whether the bottleneck is Wi-Fi
          coverage or your ISP plan itself.
        </li>
      </ul>
    ),
  },
];

export default function FaqSection({ theme = COOL_GRADIENTS[0] }) {
  const [openId, setOpenId] = useState('good-speeds');

  const toggle = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      className="glass-panel w-full rounded-2xl overflow-hidden"
      aria-labelledby="faq-heading"
    >
      <div className="flex items-center gap-2.5 px-4 sm:px-5 py-3.5 border-b border-slate-800/80">
        <div
          className="flex h-7 w-7 items-center justify-center rounded-lg border"
          style={{
            background: `linear-gradient(135deg, ${theme.fillPrimary}, ${theme.fillSecondary})`,
            borderColor: `${theme.primary}40`,
          }}
        >
          <BookOpen className="h-3.5 w-3.5 text-white" />
        </div>
        <div>
          <h2 id="faq-heading" className="text-sm font-semibold text-white">
            Internet Speed Guide &amp; FAQ
          </h2>
          <p className="text-[11px] text-slate-400">
            Understand your results and learn how to get faster, lower-latency performance
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-800/75">
        {FAQ_ITEMS.map((item) => {
          const Icon = item.icon;
          const isOpen = openId === item.id;

          return (
            <div key={item.id}>
              <button
                type="button"
                onClick={() => toggle(item.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left transition-colors hover:bg-slate-800/25 focus:outline-none focus-visible:bg-slate-800/35"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className="h-4 w-4 shrink-0"
                    style={{ color: isOpen ? theme.primary : '#94a3b8' }}
                  />
                  <span className="text-xs sm:text-[13px] font-semibold text-slate-100">
                    {item.question}
                  </span>
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-white' : ''
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: 'easeInOut' }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 sm:px-5 pb-4 pt-0.5">{item.content}</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
