"use client";

import { useEffect, useRef, useMemo } from "react";
import ReactConfetti from "react-confetti";
import { Participant } from "@/lib/types";
import { hexToRgb, lightenColor } from "@/lib/utils";

export type CelebType = "confetti" | "fireworks" | "stars" | "emoji" | "coins";

// ─── shared types ──────────────────────────────────────────────────

interface Particle {
  x: number; y: number; vx: number; vy: number;
  r: number; life: number; color: string;
  trail: { x: number; y: number }[];
}

interface Star {
  x: number; y: number; vx: number; vy: number;
  r: number; life: number; color: string;
}

interface Coin {
  x: number; y: number; vy: number; vx: number;
  r: number; spin: number; spinSpeed: number;
  life: number; startTime: number;
}

// ─── Fireworks ─────────────────────────────────────────────────────

function FireworksCanvas({ winner }: { winner: Participant }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const anim = useRef(0);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const W = canvas.width, H = canvas.height;
    const particles: Particle[] = [];
    const startMs = performance.now();

    const WAVES: [number, number, number][] = [
      [80,  0.2, 0.28], [80,  0.5, 0.22], [80,  0.78, 0.30], [80,  0.35, 0.45],
      [900, 0.6, 0.25], [900, 0.3, 0.35], [900, 0.72, 0.42], [900, 0.15, 0.30], [900, 0.5, 0.5],
      [1800, 0.4, 0.20], [1800, 0.65, 0.32], [1800, 0.25, 0.40], [1800, 0.55, 0.45],
      [2700, 0.45, 0.25], [2700, 0.20, 0.35], [2700, 0.75, 0.28],
    ];
    let wi = 0;

    const COLORS = [winner.color, "#FFD700", lightenColor(winner.color, 60), "#fff", "#FFF0A0", "#FF6FD8"];

    const burst = (x: number, y: number) => {
      for (let i = 0; i < 55; i++) {
        const a = (i / 55) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const s = 3.5 + Math.random() * 7;
        particles.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          r: 2.5 + Math.random() * 2.5, life: 1,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          trail: [],
        });
      }
    };

    const draw = (ts: number) => {
      const elapsed = ts - startMs;
      while (wi < WAVES.length && elapsed >= WAVES[wi][0]) {
        burst(W * WAVES[wi][1], H * WAVES[wi][2]);
        wi++;
      }

      ctx.clearRect(0, 0, W, H);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 6) p.trail.shift();

        p.vy += 0.09;
        p.vx *= 0.985;
        p.x += p.vx; p.y += p.vy;
        p.life -= 0.014;

        if (p.life <= 0) { particles.splice(i, 1); continue; }

        const [r, g, b] = hexToRgb(p.color);
        p.trail.forEach((t, ti) => {
          const a = (ti / p.trail.length) * p.life * 0.45;
          ctx.beginPath();
          ctx.arc(t.x, t.y, p.r * 0.45, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
          ctx.fill();
        });
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r},${g},${b},${p.life})`;
        ctx.fill();

        // Sparkle cross on some particles
        if (p.r > 3.5 && Math.random() < 0.06) {
          ctx.save();
          ctx.globalAlpha = p.life * 0.7;
          ctx.translate(p.x, p.y);
          ctx.rotate(elapsed * 0.003);
          ctx.fillStyle = "#fff";
          for (let d = 0; d < 4; d++) {
            ctx.rotate(Math.PI / 2);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.r * 2.2, 0); ctx.lineTo(0, p.r * 0.35); ctx.fill();
          }
          ctx.restore();
        }
      }

      if (elapsed < 5500) anim.current = requestAnimationFrame(draw);
    };

    anim.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(anim.current);
  }, [winner]);

  return <canvas ref={ref} className="fixed inset-0 pointer-events-none z-65" />;
}

// ─── Stars ─────────────────────────────────────────────────────────

function StarsCanvas({ winner }: { winner: Participant }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const anim = useRef(0);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const CX = canvas.width / 2, CY = canvas.height * 0.42;
    const stars: Star[] = [];
    const COLORS = [winner.color, "#FFD700", "#FFFBE6", "#FFF176", lightenColor(winner.color, 70), "#FFFFFF"];

    // Big central burst
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
      const s = 5 + Math.random() * 11;
      stars.push({
        x: CX + (Math.random() - 0.5) * 20,
        y: CY + (Math.random() - 0.5) * 20,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        r: 1.5 + Math.random() * 3.5, life: 1,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      });
    }

    // Trailing sparkles
    let t2 = 0;
    const addSparkles = () => {
      for (let i = 0; i < 40; i++) {
        const a = Math.random() * Math.PI * 2;
        const dist = 60 + Math.random() * 200;
        stars.push({
          x: CX + Math.cos(a) * dist, y: CY + Math.sin(a) * dist,
          vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 4,
          r: 1 + Math.random() * 2.5, life: 0.8 + Math.random() * 0.2,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
        });
      }
    };
    const addTimer = setTimeout(addSparkles, 600);

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        s.vx *= 0.966; s.vy *= 0.966; s.vy += 0.04;
        s.x += s.vx; s.y += s.vy;
        s.life -= 0.013;
        if (s.life <= 0) { stars.splice(i, 1); continue; }

        const [r, g, b] = hexToRgb(s.color);
        ctx.save();
        ctx.globalAlpha = s.life;
        ctx.translate(s.x, s.y);

        // Draw 4-pointed star
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.beginPath();
        const pts = 8;
        for (let pt = 0; pt < pts; pt++) {
          const ang = (pt / pts) * Math.PI * 2;
          const rad = pt % 2 === 0 ? s.r * 2.2 : s.r * 0.7;
          pt === 0 ? ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad)
                   : ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        ctx.closePath();
        ctx.fill();

        // Glow
        ctx.shadowColor = `rgb(${r},${g},${b})`;
        ctx.shadowBlur = s.r * 3;
        ctx.fill();
        ctx.restore();
      }

      if (stars.length > 0 || t2 < 700) anim.current = requestAnimationFrame(draw);
    };

    t2 = 1; // mark started
    anim.current = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(anim.current); clearTimeout(addTimer); };
  }, [winner]);

  return <canvas ref={ref} className="fixed inset-0 pointer-events-none z-65" />;
}

// ─── Gold Coins ────────────────────────────────────────────────────

function CoinsCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const anim = useRef(0);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const W = canvas.width, H = canvas.height;
    const startMs = performance.now();

    const coins: Coin[] = Array.from({ length: 28 }, () => ({
      x: Math.random() * W,
      y: -30 - Math.random() * 300,
      vy: 2 + Math.random() * 4,
      vx: (Math.random() - 0.5) * 1.5,
      r: 12 + Math.random() * 12,
      spin: Math.random() * Math.PI * 2,
      spinSpeed: (0.04 + Math.random() * 0.08) * (Math.random() > 0.5 ? 1 : -1),
      life: 1,
      startTime: performance.now() + Math.random() * 800,
    }));

    const draw = (ts: number) => {
      const elapsed = ts - startMs;
      ctx.clearRect(0, 0, W, H);

      coins.forEach((c) => {
        if (ts < c.startTime) return;
        c.vy += 0.06;
        c.x += c.vx; c.y += c.vy;
        c.spin += c.spinSpeed;

        if (c.y > H + 40) {
          c.y = -40; c.x = Math.random() * W; c.vy = 2 + Math.random() * 3;
          if (elapsed > 4000) c.life -= 0.1;
        }
        if (c.life <= 0) return;

        const w = Math.abs(Math.cos(c.spin)) * c.r;
        const isFace = Math.cos(c.spin) > 0;

        ctx.save();
        ctx.globalAlpha = Math.min(1, c.life);
        ctx.translate(c.x, c.y);

        // Shadow
        ctx.shadowColor = "rgba(0,0,0,0.2)";
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 3;

        // Coin body
        const grad = ctx.createLinearGradient(-w, -c.r, w, c.r);
        if (isFace) {
          grad.addColorStop(0, "#FFF176");
          grad.addColorStop(0.3, "#FFD700");
          grad.addColorStop(0.7, "#F9A825");
          grad.addColorStop(1, "#E65100");
        } else {
          grad.addColorStop(0, "#E65100");
          grad.addColorStop(0.5, "#F9A825");
          grad.addColorStop(1, "#FFF176");
        }
        ctx.beginPath();
        ctx.ellipse(0, 0, w, c.r, 0, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        // $ symbol on face side
        if (w > c.r * 0.4 && isFace) {
          ctx.shadowBlur = 0;
          ctx.fillStyle = "rgba(180,100,0,0.8)";
          ctx.font = `bold ${c.r * 0.9}px Inter`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("$", 0, 0);
        }

        ctx.restore();
      });

      if (elapsed < 6000) anim.current = requestAnimationFrame(draw);
    };

    anim.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(anim.current);
  }, []);

  return <canvas ref={ref} className="fixed inset-0 pointer-events-none z-65" />;
}

// ─── Emoji Storm ───────────────────────────────────────────────────

const CELEB_EMOJIS = ["🎉", "🎊", "🥳", "🎈", "🌟", "💫", "⭐", "🏆", "👑", "🎆", "🎇", "✨", "🎁", "🎀", "🥂", "🎖️", "🌈", "🎵"];

function EmojiStorm() {
  const emojis = useMemo(
    () =>
      Array.from({ length: 32 }, (_, i) => ({
        id: i,
        emoji: CELEB_EMOJIS[Math.floor(Math.random() * CELEB_EMOJIS.length)],
        left: 2 + Math.random() * 94,
        size: 22 + Math.random() * 38,
        dur: 3.8 + Math.random() * 3.2,
        delay: Math.random() * 2.5,
        spin: (Math.random() > 0.5 ? 1 : -1) * (200 + Math.random() * 380),
      })),
    [],
  );

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-65">
      {emojis.map((e) => (
        <div
          key={e.id}
          className="absolute bottom-0 emoji-float select-none"
          style={{
            left: `${e.left}%`,
            fontSize: `${e.size}px`,
            lineHeight: 1,
            ["--emoji-dur" as string]: `${e.dur}s`,
            ["--emoji-delay" as string]: `${e.delay}s`,
            ["--emoji-spin" as string]: `${e.spin}deg`,
          }}
        >
          {e.emoji}
        </div>
      ))}
    </div>
  );
}

// ─── Enhanced Confetti ─────────────────────────────────────────────

function ConfettiEffect({ winner }: { winner: Participant }) {
  const dims = useMemo(() => ({ w: window.innerWidth, h: window.innerHeight }), []);
  return (
    <ReactConfetti
      width={dims.w}
      height={dims.h}
      recycle={false}
      numberOfPieces={420}
      gravity={0.22}
      initialVelocityY={14}
      colors={[winner.color, "#FFD700", lightenColor(winner.color, 50), "#fff", "#F0E6FF", "#FF6FD8", "#A8EDEA"]}
      style={{ position: "fixed", top: 0, left: 0, zIndex: 65, pointerEvents: "none" }}
    />
  );
}

// ─── Main export ───────────────────────────────────────────────────

interface CelebProps {
  type: CelebType;
  winner: Participant;
  active: boolean;
}

export default function Celebration({ type, winner, active }: CelebProps) {
  if (!active) return null;
  switch (type) {
    case "confetti":  return <ConfettiEffect winner={winner} />;
    case "fireworks": return <FireworksCanvas winner={winner} />;
    case "stars":     return <StarsCanvas winner={winner} />;
    case "emoji":     return <EmojiStorm />;
    case "coins":     return <CoinsCanvas />;
  }
}
