# Quantum — Internet Speed Test

A modern, frontend-only dark-mode glassmorphic Internet Speed Test web app measuring real WAN/ISP **Download (Mbps / MB/s)**, **Upload (Mbps / MB/s)**, **Ping (ms)**, and **Jitter (ms)** directly against public **Cloudflare Speed Test CDN** endpoints—no backend server or database required.

## Features

- **Exact 3-Phase Measurement Engine (`Download → Ping & Jitter → Upload`)**
  1. **Download (1st)**: 4 parallel streaming `fetch` connections (`speed.cloudflare.com/__down`) for ~9 seconds, discarding the first 1 second (TCP slow-start ramp-up).
  2. **Ping & Jitter (2nd)**: 1 warm-up probe + 10 sequential minimal requests (`bytes=0`) calculating median RTT and average consecutive deviation (jitter).
  3. **Upload (3rd)**: 4 parallel `XMLHttpRequest` streams (`speed.cloudflare.com/__up`) sending uncompressible random binary `Blob` payloads (`crypto.getRandomValues`) with live `upload.onprogress` tracking and 1s slow-start discard.
- **Rotating Cool-Color Gradients**: Cycles automatically across 6 curated palettes (`Electric Cyan → Indigo`, `Arctic Teal → Royal Blue`, `Ice Aqua → Violet`, `Sky Blue → Emerald Mint`, `Cobalt → Neon Cyan`, `Mint → Sapphire`) on every new test, updating the gauge arc, ambient glow, active phase bar, `GO` / `TEST AGAIN` button, brand accent, footer, and dual-line stability chart.
- **Live Visualizations**: Radial SVG speedometer gauge with auto-scaling ticks (`0–1G` / `0–5G`) and a real-time **Dual-Line Throughput Stability** area chart plotting both Download & Upload curves.
- **Post-Test Connection Quality Breakdown**: Hidden while idle or running, smoothly revealed right after Upload finishes. Scores **Browsing**, **Gaming**, **Streaming**, and **Video Calling** across a 5-tier scale (`Very Poor` → `Great`) with segmented 5-bar indicators, **Runs Smoothly** items (emerald check), and **May Buffer / Lag** items (amber warning).
- **Controls & History**: `Mbps ↔ MB/s` dynamic unit toggle and last-10 test history persisted in `localStorage` with `Clear History`.

## Quick Start

```bash
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

To build for static hosting:

```bash
npm run build
npm run preview
```
