import { useEffect, useRef } from 'react';

interface ConfettiCanvasProps {
  active: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
}

const COLORS = [
  '#facc15', // yellow
  '#4ade80', // green
  '#38bdf8', // sky
  '#f472b6', // pink
  '#fb923c', // orange
  '#a78bfa', // violet
  '#ffffff', // white
];

export function ConfettiCanvas({ active }: ConfettiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = [];
    const width = window.innerWidth;
    const height = window.innerHeight;

    // Two celebratory bursts from upper-left & upper-right cannons
    const total = 110;
    for (let i = 0; i < total; i++) {
      const fromLeft = i % 2 === 0;
      const originX = fromLeft ? width * 0.18 : width * 0.82;
      const originY = height * 0.25;
      const angle = fromLeft
        ? -Math.PI / 3 + (Math.random() - 0.5) * 1.1
        : (-2 * Math.PI) / 3 + (Math.random() - 0.5) * 1.1;
      const speed = 6 + Math.random() * 11;

      particles.push({
        x: originX + (Math.random() - 0.5) * 40,
        y: originY + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        w: 7 + Math.random() * 7,
        h: 4 + Math.random() * 5,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.28,
        life: 0,
        maxLife: 110 + Math.random() * 70,
      });
    }

    let frameId = 0;

    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      let aliveCount = 0;
      for (const p of particles) {
        p.life += 1;
        if (p.life >= p.maxLife) continue;
        aliveCount++;

        p.vy += 0.22; // gravity
        p.vx *= 0.985; // gentle air drag
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;

        const alpha =
          p.life > p.maxLife * 0.72
            ? Math.max(0, 1 - (p.life - p.maxLife * 0.72) / (p.maxLife * 0.28))
            : 1;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }

      if (aliveCount > 0) {
        frameId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
