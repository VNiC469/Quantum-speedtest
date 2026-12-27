import React, { useEffect, useRef } from 'react';

export const SEASON_MODES = [
  { id: 'auto', label: 'Auto' },
  { id: 'snow', label: 'Snow' },
  { id: 'blossoms', label: 'Blossoms' },
  { id: 'rain', label: 'Rain' },
  { id: 'embers', label: 'Embers' },
  { id: 'off', label: 'Off' },
];

export function detectCurrentSeasonEffect(date = new Date()) {
  const m = date.getMonth(); // 0 = Jan ... 11 = Dec
  if (m === 11 || m === 0 || m === 1) return 'snow'; // Dec – Feb (Winter)
  if (m >= 2 && m <= 4) return 'blossoms'; // Mar – May (Spring)
  if (m >= 5 && m <= 7) return 'rain'; // Jun – Aug (Monsoon)
  return 'embers'; // Sep – Nov (Festive / Autumn)
}

export function getSeasonLabel(effect) {
  switch (effect) {
    case 'snow':
      return 'Snow';
    case 'blossoms':
      return 'Blossoms';
    case 'rain':
      return 'Rain';
    case 'embers':
      return 'Embers';
    default:
      return 'Off';
  }
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function createParticle(effect, width, height, scatterY = true) {
  if (effect === 'snow') {
    return {
      x: Math.random() * width,
      y: scatterY ? Math.random() * height : -10,
      r: randomBetween(1.4, 3.6),
      vy: randomBetween(0.32, 0.92),
      vx: randomBetween(-0.18, 0.18),
      phase: Math.random() * Math.PI * 2,
      swayAmp: randomBetween(0.25, 0.65),
      alpha: randomBetween(0.18, 0.44),
    };
  }
  if (effect === 'blossoms') {
    const palette = [
      'rgba(249, 168, 212, ', // soft sakura pink
      'rgba(233, 213, 255, ', // pale lavender
      'rgba(186, 230, 253, ', // spring ice blue
    ];
    return {
      x: Math.random() * width,
      y: scatterY ? Math.random() * height : -14,
      r: randomBetween(2.2, 5.2),
      vy: randomBetween(0.22, 0.62),
      vx: randomBetween(0.15, 0.55),
      rot: Math.random() * Math.PI * 2,
      vRot: randomBetween(-0.015, 0.015),
      phase: Math.random() * Math.PI * 2,
      color: palette[Math.floor(Math.random() * palette.length)],
      alpha: randomBetween(0.16, 0.38),
      isOrb: Math.random() > 0.55,
    };
  }
  if (effect === 'rain') {
    return {
      x: Math.random() * (width + 120) - 60,
      y: scatterY ? Math.random() * height : randomBetween(-140, -10),
      len: randomBetween(14, 28),
      vy: randomBetween(7.5, 12.5),
      vx: randomBetween(-1.8, -1.2),
      alpha: randomBetween(0.14, 0.32),
    };
  }
  // embers (Festive / Autumn)
  const emberPalette = [
    'rgba(251, 191, 36, ', // warm gold
    'rgba(245, 158, 11, ', // amber
    'rgba(253, 224, 71, ', // soft champagne glow
  ];
  return {
    x: Math.random() * width,
    y: scatterY ? Math.random() * height : height + 12,
    r: randomBetween(1.4, 3.3),
    vy: randomBetween(-0.75, -0.25),
    vx: randomBetween(-0.22, 0.22),
    phase: Math.random() * Math.PI * 2,
    twinkleSpeed: randomBetween(0.015, 0.038),
    color: emberPalette[Math.floor(Math.random() * emberPalette.length)],
    alpha: randomBetween(0.18, 0.44),
  };
}

function getParticleCount(effect, width) {
  const isMobile = width < 768;
  switch (effect) {
    case 'snow':
      return isMobile ? 22 : 46;
    case 'blossoms':
      return isMobile ? 18 : 36;
    case 'rain':
      return isMobile ? 26 : 54;
    case 'embers':
      return isMobile ? 20 : 40;
    default:
      return 0;
  }
}

export default function SeasonalBackground({ mode = 'auto' }) {
  const canvasRef = useRef(null);
  const resolvedEffect = mode === 'auto' ? detectCurrentSeasonEffect() : mode;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    if (resolvedEffect === 'off') {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return undefined;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return undefined;
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles = [];
    let rafId = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = getParticleCount(resolvedEffect, width);
      if (particles.length > targetCount) {
        particles = particles.slice(0, targetCount);
      } else {
        while (particles.length < targetCount) {
          particles.push(createParticle(resolvedEffect, width, height, true));
        }
      }
    };

    resize();
    window.addEventListener('resize', resize);

    let tick = 0;
    const render = () => {
      tick += 1;
      ctx.clearRect(0, 0, width, height);

      if (resolvedEffect === 'snow') {
        for (const p of particles) {
          p.phase += 0.012;
          p.x += p.vx + Math.sin(p.phase) * p.swayAmp;
          p.y += p.vy;

          if (p.y > height + 10) {
            p.y = -10;
            p.x = Math.random() * width;
          }
          if (p.x > width + 10) p.x = -10;
          if (p.x < -10) p.x = width + 10;

          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.2);
          grad.addColorStop(0, `rgba(224, 242, 254, ${p.alpha})`);
          grad.addColorStop(0.5, `rgba(186, 230, 253, ${p.alpha * 0.45})`);
          grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (resolvedEffect === 'blossoms') {
        for (const p of particles) {
          p.phase += 0.014;
          p.x += p.vx + Math.sin(p.phase) * 0.45;
          p.y += p.vy;
          p.rot += p.vRot;

          if (p.y > height + 16 || p.x > width + 20) {
            Object.assign(p, createParticle('blossoms', width, height, false));
          }

          if (p.isOrb) {
            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.6);
            grad.addColorStop(0, `${p.color}${p.alpha})`);
            grad.addColorStop(1, `${p.color}0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 2.6, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = `${p.color}${p.alpha})`;
            ctx.beginPath();
            ctx.ellipse(0, 0, p.r * 1.15, p.r * 0.58, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      } else if (resolvedEffect === 'rain') {
        ctx.lineWidth = 1;
        ctx.lineCap = 'round';
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;

          if (p.y > height + 20 || p.x < -80) {
            Object.assign(p, createParticle('rain', width, height, false));
          }

          ctx.strokeStyle = `rgba(125, 211, 252, ${p.alpha})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.6, p.y + p.len);
          ctx.stroke();
        }
      } else if (resolvedEffect === 'embers') {
        for (const p of particles) {
          p.phase += p.twinkleSpeed;
          p.x += p.vx + Math.sin(tick * 0.01 + p.phase) * 0.3;
          p.y += p.vy;

          if (p.y < -14) {
            Object.assign(p, createParticle('embers', width, height, false));
          }
          if (p.x > width + 10) p.x = -10;
          if (p.x < -10) p.x = width + 10;

          const twinkle = 0.65 + 0.35 * Math.sin(p.phase);
          const a = p.alpha * twinkle;
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.8);
          grad.addColorStop(0, `${p.color}${a})`);
          grad.addColorStop(0.45, `${p.color}${a * 0.45})`);
          grad.addColorStop(1, `${p.color}0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [resolvedEffect]);

  return (
    <canvas
      ref={canvasRef}
      id="seasonalCanvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
