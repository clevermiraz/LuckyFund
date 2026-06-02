"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Participant, GlobeState } from "@/lib/types";
import { secureRandom, secureRandomInt, getInitials, lightenColor, darkenColor, hexWithAlpha } from "@/lib/utils";
import { playDrawMusicVariant } from "@/lib/banglaMusic";

interface Ball {
  id: string;
  participant: Participant;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  scale: number;
  angle: number;      // orbit angle for vortex
  orbitR: number;     // current orbit radius
  orbitSpeed: number; // individual orbit speed
}

interface Props {
  participants: Participant[];
  onWinner: (winner: Participant) => void;
  soundEnabled: boolean;
  globeState: GlobeState;
  setGlobeState: (s: GlobeState) => void;
  musicTrack: number;
}

const CX = 220;
const CY = 205;
const GLOBE_R = 170;

function ballRadius(n: number) {
  if (n <= 4) return 32;
  if (n <= 8) return 26;
  if (n <= 12) return 20;
  return 16;
}

function playNote(freq: number, duration = 0.08, vol = 0.1) {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {}
}

export default function GlobeMachine({ participants, onWinner, soundEnabled, globeState, setGlobeState, musicTrack }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ballsRef = useRef<Ball[]>([]);
  const winnerRef = useRef<Ball | null>(null);
  const animRef = useRef<number>(0);
  const stateRef = useRef<GlobeState>("idle");
  const drawingStartRef = useRef<number>(0);
  const winnerSelectedRef = useRef<boolean>(false);
  const doneCalledRef = useRef<boolean>(false); // ← prevents duplicate onWinner calls
  const [isReady, setIsReady] = useState(false);

  stateRef.current = globeState;

  // Initialize balls when participants change
  const initBalls = useCallback(() => {
    const n = participants.length;
    if (n === 0) { ballsRef.current = []; return; }
    const r = ballRadius(n);
    // Place balls evenly around a smaller circle initially
    ballsRef.current = participants.map((p, i) => {
      const angle = (i / n) * Math.PI * 2;
      const dist = (GLOBE_R - r) * 0.55;
      return {
        id: p.id,
        participant: p,
        x: CX + Math.cos(angle) * dist,
        y: CY + Math.sin(angle) * dist,
        vx: (secureRandom() - 0.5) * 1.2,
        vy: (secureRandom() - 0.5) * 1.2,
        r,
        alpha: 1,
        scale: 1,
        angle,
        orbitR: dist,
        orbitSpeed: 0.005 + secureRandom() * 0.01,
      };
    });
    winnerRef.current = null;
    winnerSelectedRef.current = false;
    setIsReady(true);
  }, [participants]);

  // Re-init whenever participants change OR whenever we return to idle (fix empty-globe-after-draw bug)
  useEffect(() => {
    if (globeState === "idle") initBalls();
  }, [participants, globeState, initBalls]);

  // ── Canvas rendering ──────────────────────────────────────────────

  const drawGlobeBackground = (ctx: CanvasRenderingContext2D, drawProgress: number) => {
    // Outer glow pulse during drawing
    if (drawProgress > 0) {
      const glowR = GLOBE_R + 20 + drawProgress * 30;
      const glow = ctx.createRadialGradient(CX, CY, GLOBE_R * 0.9, CX, CY, glowR);
      const intensity = drawProgress * 0.35;
      glow.addColorStop(0, `rgba(124,58,237,${intensity})`);
      glow.addColorStop(1, "rgba(124,58,237,0)");
      ctx.beginPath();
      ctx.arc(CX, CY, glowR, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();
    }

    // Clip to sphere
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, GLOBE_R, 0, Math.PI * 2);
    ctx.clip();

    // Sphere body gradient
    const bg = ctx.createRadialGradient(CX - GLOBE_R * 0.2, CY - GLOBE_R * 0.25, GLOBE_R * 0.05, CX + GLOBE_R * 0.1, CY + GLOBE_R * 0.15, GLOBE_R);
    if (drawProgress > 0.5) {
      bg.addColorStop(0, "#ECE5FF");
      bg.addColorStop(0.55, "#D4C8FF");
      bg.addColorStop(1, "#A488F0");
    } else {
      bg.addColorStop(0, "#F0ECFF");
      bg.addColorStop(0.55, "#DDD5FF");
      bg.addColorStop(1, "#B8A4F2");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(CX - GLOBE_R - 4, CY - GLOBE_R - 4, (GLOBE_R + 4) * 2, (GLOBE_R + 4) * 2);

    // Inner radial lines (subtle, for depth)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.lineTo(CX + Math.cos(a) * GLOBE_R, CY + Math.sin(a) * GLOBE_R);
      ctx.strokeStyle = `rgba(255,255,255,${0.04 + drawProgress * 0.04})`;
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    ctx.restore();
  };

  const drawGlassOverlay = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, GLOBE_R, 0, Math.PI * 2);
    ctx.clip();

    // Primary specular highlight (top-left)
    const hl1 = ctx.createRadialGradient(CX - GLOBE_R * 0.38, CY - GLOBE_R * 0.38, 0, CX - GLOBE_R * 0.1, CY - GLOBE_R * 0.05, GLOBE_R * 0.65);
    hl1.addColorStop(0, "rgba(255,255,255,0.62)");
    hl1.addColorStop(0.35, "rgba(255,255,255,0.18)");
    hl1.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = hl1;
    ctx.fillRect(CX - GLOBE_R, CY - GLOBE_R, GLOBE_R * 2, GLOBE_R * 2);

    // Bottom reflection (soft)
    const hl2 = ctx.createRadialGradient(CX, CY + GLOBE_R * 0.7, 0, CX, CY + GLOBE_R * 0.5, GLOBE_R * 0.55);
    hl2.addColorStop(0, "rgba(255,255,255,0.2)");
    hl2.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = hl2;
    ctx.fillRect(CX - GLOBE_R, CY - GLOBE_R, GLOBE_R * 2, GLOBE_R * 2);

    ctx.restore();
  };

  const drawBall = (ctx: CanvasRenderingContext2D, ball: Ball) => {
    const { x, y, r, participant, alpha, scale } = ball;
    const sr = r * scale;
    if (sr <= 0 || alpha <= 0) return;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Drop shadow
    ctx.shadowColor = hexWithAlpha(participant.color, 0.45);
    ctx.shadowBlur = sr * 0.6;
    ctx.shadowOffsetY = sr * 0.15;

    // Ball base gradient (3D sphere illusion)
    const grad = ctx.createRadialGradient(x - sr * 0.28, y - sr * 0.35, sr * 0.04, x, y, sr);
    grad.addColorStop(0, lightenColor(participant.color, 80));
    grad.addColorStop(0.45, participant.color);
    grad.addColorStop(1, darkenColor(participant.color, 50));
    ctx.beginPath();
    ctx.arc(x, y, sr, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Specular highlight
    const hl = ctx.createRadialGradient(x - sr * 0.27, y - sr * 0.33, 0, x - sr * 0.1, y - sr * 0.15, sr * 0.52);
    hl.addColorStop(0, "rgba(255,255,255,0.75)");
    hl.addColorStop(0.5, "rgba(255,255,255,0.2)");
    hl.addColorStop(1, "rgba(255,255,255,0)");
    ctx.beginPath();
    ctx.arc(x, y, sr, 0, Math.PI * 2);
    ctx.fillStyle = hl;
    ctx.fill();

    // Name text
    const fontSize = Math.max(9, sr * 0.46);
    ctx.font = `bold ${fontSize}px Inter, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 3;
    const initials = getInitials(participant.name);
    // If scale is large enough, show full short name
    if (scale > 1.5 && participant.name.length <= 10) {
      const nameFontSize = Math.max(11, sr * 0.28);
      ctx.font = `bold ${nameFontSize}px Inter, sans-serif`;
      ctx.fillText(participant.name, x, y);
    } else {
      ctx.fillText(initials, x, y);
    }

    ctx.restore();
  };

  const drawRim = (ctx: CanvasRenderingContext2D, drawProgress: number) => {
    // Outer rim
    ctx.beginPath();
    ctx.arc(CX, CY, GLOBE_R, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(124,58,237,${0.25 + drawProgress * 0.45})`;
    ctx.lineWidth = 2 + drawProgress * 2.5;
    ctx.stroke();

    // Inner subtle rim
    ctx.beginPath();
    ctx.arc(CX, CY, GLOBE_R - 4, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,255,255,${0.15 + drawProgress * 0.1})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };

  // ── Physics update ────────────────────────────────────────────────

  const updatePhysics = useCallback((timestamp: number) => {
    const state = stateRef.current;
    const balls = ballsRef.current;
    const n = balls.length;
    if (n === 0) return;

    if (state === "idle") {
      // Gentle brownian floating inside sphere
      const G = 0.025; // very soft gravity
      const MAX_V = 1.8;
      const DAMPING = 0.997;

      balls.forEach((b) => {
        b.vy += G;
        b.vx *= DAMPING;
        b.vy *= DAMPING;

        // Speed cap
        const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        if (speed > MAX_V) { b.vx = (b.vx / speed) * MAX_V; b.vy = (b.vy / speed) * MAX_V; }

        b.x += b.vx;
        b.y += b.vy;

        // Sphere boundary bounce
        const dx = b.x - CX;
        const dy = b.y - CY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const maxDist = GLOBE_R - b.r;
        if (dist > maxDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const dot = b.vx * nx + b.vy * ny;
          b.vx -= 1.6 * dot * nx;
          b.vy -= 1.6 * dot * ny;
          b.x = CX + nx * maxDist;
          b.y = CY + ny * maxDist;
        }
      });

      // Simple separation
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const dx = balls[j].x - balls[i].x;
          const dy = balls[j].y - balls[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const minDist = balls[i].r + balls[j].r;
          if (dist < minDist && dist > 0) {
            const overlap = (minDist - dist) / 2;
            const nx = dx / dist;
            const ny = dy / dist;
            balls[i].x -= nx * overlap;
            balls[i].y -= ny * overlap;
            balls[j].x += nx * overlap;
            balls[j].y += ny * overlap;
            const dvx = balls[j].vx - balls[i].vx;
            const dvy = balls[j].vy - balls[i].vy;
            const dot = dvx * nx + dvy * ny;
            if (dot < 0) {
              balls[i].vx += dot * nx * 0.4;
              balls[i].vy += dot * ny * 0.4;
              balls[j].vx -= dot * nx * 0.4;
              balls[j].vy -= dot * ny * 0.4;
            }
          }
        }
      }
    }

    if (state === "drawing") {
      const elapsed = (timestamp - drawingStartRef.current) / 1000;
      const DRAW_DURATION = 3.2;
      const progress = Math.min(elapsed / DRAW_DURATION, 1);

      // Ease in to vortex
      const vortexStrength = 0.18 + progress * 0.55;
      const centerPull = 0.012 + progress * 0.025;
      const MAX_V = 3 + progress * 9;

      balls.forEach((b) => {
        const dx = b.x - CX;
        const dy = b.y - CY;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;

        // Tangential (vortex) force
        const tx = -dy / dist;
        const ty = dx / dist;
        b.vx += tx * vortexStrength;
        b.vy += ty * vortexStrength;

        // Center attraction (keep them orbiting, not escaping)
        b.vx -= (dx / dist) * centerPull * dist;
        b.vy -= (dy / dist) * centerPull * dist;

        // Speed cap
        const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        if (speed > MAX_V) { b.vx = (b.vx / speed) * MAX_V; b.vy = (b.vy / speed) * MAX_V; }

        b.x += b.vx;
        b.y += b.vy;

        // Sphere boundary
        const dx2 = b.x - CX;
        const dy2 = b.y - CY;
        const d2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
        const maxDist = GLOBE_R - b.r;
        if (d2 > maxDist) {
          const nx = dx2 / d2;
          const ny = dy2 / d2;
          const dot = b.vx * nx + b.vy * ny;
          b.vx -= 1.8 * dot * nx;
          b.vy -= 1.8 * dot * ny;
          b.x = CX + nx * maxDist;
          b.y = CY + ny * maxDist;
        }
      });

      // Select winner at peak
      if (progress >= 0.88 && !winnerSelectedRef.current) {
        winnerSelectedRef.current = true;
        const winnerBall = balls[secureRandomInt(0, balls.length - 1)];
        winnerRef.current = winnerBall;
        if (soundEnabled) playNote(880, 0.15, 0.15);
      }

      // After duration: transition to selected
      if (progress >= 1) {
        setGlobeState("selected");
      }
    }

    if (state === "selected") {
      const winner = winnerRef.current;
      if (!winner) return;

      // Winner moves to center, grows
      const dx = CX - winner.x;
      const dy = CY - winner.y;
      winner.x += dx * 0.1;
      winner.y += dy * 0.1;
      winner.scale = Math.min(3.2, winner.scale + 0.04);
      winner.vx *= 0.8;
      winner.vy *= 0.8;

      // Others fade and shrink
      balls.forEach((b) => {
        if (b.id !== winner.id) {
          b.alpha = Math.max(0, b.alpha - 0.025);
          b.scale = Math.max(0.3, b.scale - 0.015);
          b.vx *= 0.92;
          b.vy *= 0.92;
          b.x += b.vx;
          b.y += b.vy;
        }
      });

      // When winner is large enough, trigger done — guard with doneCalledRef to fire exactly once
      if (winner.scale >= 2.8 && !doneCalledRef.current) {
        doneCalledRef.current = true;
        setTimeout(() => {
          setGlobeState("done");
          onWinner(winner.participant);
        }, 400);
      }
    }
  }, [onWinner, setGlobeState, soundEnabled]);

  // ── Main render loop ──────────────────────────────────────────────

  const renderFrame = useCallback((timestamp: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    updatePhysics(timestamp);

    const state = stateRef.current;
    const drawProgress = state === "drawing"
      ? Math.min((timestamp - drawingStartRef.current) / 3200, 1)
      : state === "selected" ? 1
      : 0;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawGlobeBackground(ctx, drawProgress);

    // Draw non-winner balls first (depth sort by y)
    const winner = winnerRef.current;
    const sortedBalls = [...ballsRef.current].sort((a, b) => a.y - b.y);
    sortedBalls.forEach((b) => {
      if (winner && b.id === winner.id) return;
      drawBall(ctx, b);
    });

    // Draw winner on top
    if (winner) drawBall(ctx, winner);

    drawGlassOverlay(ctx);
    drawRim(ctx, drawProgress);

    animRef.current = requestAnimationFrame(renderFrame);
  }, [updatePhysics]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animRef.current);
  }, [renderFrame]);

  // ── Draw trigger ──────────────────────────────────────────────────

  const handleDraw = () => {
    if (globeState !== "idle" || participants.length < 2) return;
    winnerSelectedRef.current = false;
    winnerRef.current = null;
    doneCalledRef.current = false;
    drawingStartRef.current = performance.now();
    playDrawMusicVariant(musicTrack, soundEnabled);
    setGlobeState("drawing");
  };

  const canDraw = globeState === "idle" && participants.length >= 2;

  return (
    <div className="flex flex-col items-center select-none">
      {/* Canvas */}
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={440}
          height={410}
          className="block"
          style={{ maxWidth: "min(440px, 92vw)", height: "auto" }}
        />

        {participants.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <div className="text-5xl mb-2 opacity-40">🔮</div>
              <p className="text-sm text-violet-400/60 font-medium">Add participants to begin</p>
            </div>
          </div>
        )}
      </div>

      {/* Pedestal */}
      <div className="flex flex-col items-center -mt-3 pointer-events-none">
        <div
          className="w-28 h-4 rounded-t-sm"
          style={{
            background: "linear-gradient(to bottom, #c4b5fd, #a78bfa)",
            boxShadow: "inset 0 2px 4px rgba(255,255,255,0.3), 0 2px 6px rgba(124,58,237,0.2)",
          }}
        />
        <div
          className="w-14 h-10"
          style={{
            background: "linear-gradient(to bottom, #a78bfa, #8b5cf6)",
            boxShadow: "2px 0 6px rgba(124,58,237,0.15), -2px 0 6px rgba(124,58,237,0.15)",
          }}
        />
        <div
          className="w-44 h-5 rounded-b-2xl"
          style={{
            background: "linear-gradient(to bottom, #8b5cf6, #7c3aed)",
            boxShadow: "0 6px 20px rgba(124,58,237,0.3), 0 2px 6px rgba(0,0,0,0.1)",
          }}
        />
      </div>

      {/* Draw button */}
      <div className="mt-7">
        <motion.button
          whileHover={canDraw ? { scale: 1.04, y: -2 } : {}}
          whileTap={canDraw ? { scale: 0.97 } : {}}
          onClick={handleDraw}
          disabled={!canDraw}
          className="relative overflow-hidden rounded-2xl px-12 py-4 text-base font-bold text-white disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            background: canDraw
              ? "linear-gradient(135deg, #7C3AED 0%, #6D28D9 50%, #5B21B6 100%)"
              : "linear-gradient(135deg, #9CA3AF, #6B7280)",
            boxShadow: canDraw
              ? "0 8px 32px rgba(124,58,237,0.4), 0 2px 8px rgba(124,58,237,0.3), inset 0 1px 0 rgba(255,255,255,0.15)"
              : "none",
          }}
        >
          {/* Button shimmer */}
          {canDraw && (
            <motion.div
              className="absolute inset-0 -skew-x-12"
              animate={{ x: ["-150%", "250%"] }}
              transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 }}
              style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)", width: "60%" }}
            />
          )}
          <span className="relative flex items-center gap-2.5">
            {globeState === "drawing" ? (
              <>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.6, repeat: Infinity, ease: "linear" }}
                  className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                />
                Drawing…
              </>
            ) : globeState === "selected" ? (
              <>
                <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 0.5, repeat: Infinity }}>
                  <Sparkles className="w-4 h-4" />
                </motion.div>
                Revealing…
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Draw Winner
              </>
            )}
          </span>
        </motion.button>

        {participants.length < 2 && participants.length > 0 && (
          <p className="text-center mt-2.5 text-xs text-violet-400/70">Add at least 2 participants</p>
        )}
      </div>
    </div>
  );
}
