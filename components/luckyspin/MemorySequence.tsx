"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, Play, RefreshCw, HelpCircle } from "lucide-react";

interface Props {
  soundEnabled: boolean;
}

type Phase = "idle" | "watch" | "repeat" | "wrong" | "levelup";

// 6 colorful pads — each with a distinct tone (pentatonic, pleasant)
const PADS = [
  { id: 0, color: "#7C3AED", light: "#A78BFA", freq: 329.63, emoji: "🟣" }, // E4
  { id: 1, color: "#2563EB", light: "#60A5FA", freq: 392.00, emoji: "🔵" }, // G4
  { id: 2, color: "#059669", light: "#34D399", freq: 440.00, emoji: "🟢" }, // A4
  { id: 3, color: "#D97706", light: "#FBBF24", freq: 523.25, emoji: "🟠" }, // C5
  { id: 4, color: "#DC2626", light: "#F87171", freq: 587.33, emoji: "🔴" }, // D5
  { id: 5, color: "#0891B2", light: "#22D3EE", freq: 659.25, emoji: "🩵" }, // E5
];

function playTone(freq: number, enabled: boolean, dur = 0.32) {
  if (!enabled) return;
  try {
    const ac = new AudioContext();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, ac.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g); g.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + dur + 0.02);
  } catch {}
}

function playError(enabled: boolean) {
  if (!enabled) return;
  try {
    const ac = new AudioContext();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(200, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(70, ac.currentTime + 0.45);
    g.gain.setValueAtTime(0.22, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.5);
    osc.connect(g); g.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + 0.5);
  } catch {}
}

export default function MemorySequence({ soundEnabled }: Props) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [sequence, setSequence] = useState<number[]>([]);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [userStep, setUserStep] = useState(0);
  const [level, setLevel] = useState(0);
  const [best, setBest] = useState(0);
  const [showHelp, setShowHelp] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;

  useEffect(() => {
    const b = localStorage.getItem("memseq_best");
    if (b) setBest(parseInt(b, 10));
    return () => timers.current.forEach(clearTimeout);
  }, []);

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  // Flash the sequence for the player to watch
  const playSequence = useCallback((seq: number[]) => {
    clearTimers();
    setPhase("watch");
    setActivePad(null);
    setUserStep(0);

    const stepTime = Math.max(360, 620 - seq.length * 18); // speeds up as it grows
    seq.forEach((pad, i) => {
      timers.current.push(setTimeout(() => {
        setActivePad(pad);
        playTone(PADS[pad].freq, soundEnabled);
      }, i * stepTime + 350));
      timers.current.push(setTimeout(() => {
        setActivePad(null);
      }, i * stepTime + 350 + stepTime * 0.6));
    });

    // Hand control to player
    timers.current.push(setTimeout(() => {
      setPhase("repeat");
    }, seq.length * stepTime + 350 + 100));
  }, [soundEnabled]);

  const startGame = () => {
    clearTimers();
    const first = [Math.floor(Math.random() * PADS.length)];
    setSequence(first);
    setLevel(1);
    setUserStep(0);
    playSequence(first);
  };

  const nextLevel = useCallback((prevSeq: number[]) => {
    const next = [...prevSeq, Math.floor(Math.random() * PADS.length)];
    setSequence(next);
    setLevel(next.length);
    setPhase("levelup");
    timers.current.push(setTimeout(() => playSequence(next), 700));
  }, [playSequence]);

  const handlePadClick = (padId: number) => {
    if (phaseRef.current !== "repeat") return;

    // Flash feedback
    setActivePad(padId);
    playTone(PADS[padId].freq, soundEnabled);
    timers.current.push(setTimeout(() => setActivePad(null), 200));

    // Correct?
    if (padId === sequence[userStep]) {
      const nextStep = userStep + 1;
      if (nextStep === sequence.length) {
        // Completed this round → level up
        if (sequence.length > best) {
          setBest(sequence.length);
          localStorage.setItem("memseq_best", String(sequence.length));
        }
        setPhase("watch"); // brief lock
        timers.current.push(setTimeout(() => nextLevel(sequence), 450));
      } else {
        setUserStep(nextStep);
      }
    } else {
      // Wrong!
      playError(soundEnabled);
      setPhase("wrong");
      if (sequence.length - 1 > best) {
        // (already handled best on round completion)
      }
    }
  };

  const reset = () => {
    clearTimers();
    setPhase("idle");
    setSequence([]);
    setLevel(0);
    setUserStep(0);
    setActivePad(null);
  };

  const isPlaying = phase !== "idle" && phase !== "wrong";

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-violet-500" />
          <h3 className="text-sm font-black text-gray-800">Memory Sequence</h3>
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Simon</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">🏆 Best: <strong className="text-violet-600">{best}</strong></span>
          <button onClick={() => setShowHelp((v) => !v)}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-violet-500 hover:bg-violet-50 transition-all">
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Status bar */}
      <div className="flex items-center justify-center h-9 rounded-xl bg-white/70 border border-violet-100">
        <AnimatePresence mode="wait">
          <motion.p
            key={phase}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="text-xs font-bold"
            style={{
              color: phase === "wrong" ? "#DC2626" : phase === "repeat" ? "#059669" : "#7C3AED",
            }}
          >
            {phase === "idle" && "🎯 Press Start to begin"}
            {phase === "watch" && "👀 Watch carefully..."}
            {phase === "levelup" && `🎉 Level ${level}! Get ready...`}
            {phase === "repeat" && `✨ Your turn — repeat the ${sequence.length}-step pattern (${userStep}/${sequence.length})`}
            {phase === "wrong" && "💥 Oops! Wrong pad — try again!"}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Game board */}
      <div className="relative rounded-2xl p-4"
        style={{ background: "linear-gradient(135deg,#FAFAFA,#F5F3FF)", border: "1.5px solid rgba(124,58,237,0.1)" }}>

        {/* Level badge */}
        {isPlaying && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10">
            <motion.div
              key={level}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="px-3 py-1 rounded-full text-xs font-black text-white"
              style={{ background: "linear-gradient(135deg,#7C3AED,#5B21B6)" }}
            >
              Level {level}
            </motion.div>
          </div>
        )}

        {/* 6 pads grid — 3D glossy buttons that press down when active */}
        <div className="grid grid-cols-3 gap-3 mt-6" style={{ perspective: "800px" }}>
          {PADS.map((pad) => {
            const isActive = activePad === pad.id;
            const canClick = phase === "repeat";
            return (
              <motion.button
                key={pad.id}
                onClick={() => handlePadClick(pad.id)}
                disabled={!canClick}
                whileTap={canClick ? { y: 5 } : {}}
                animate={{
                  y: isActive ? 4 : 0,
                  scale: isActive ? 1.04 : 1,
                  boxShadow: isActive
                    ? `0 2px 0 ${pad.color}, 0 0 32px ${pad.color}, 0 0 16px ${pad.color}cc, inset 0 2px 6px rgba(255,255,255,0.5)`
                    : `0 7px 0 ${pad.color}99, 0 10px 16px rgba(0,0,0,0.12), inset 0 2px 4px rgba(255,255,255,0.6)`,
                }}
                transition={{ duration: 0.1 }}
                className="aspect-[4/3] rounded-2xl flex items-center justify-center"
                style={{
                  transformStyle: "preserve-3d",
                  background: isActive
                    ? `radial-gradient(circle at 35% 30%, ${pad.light}, ${pad.color})`
                    : `linear-gradient(160deg, ${pad.color}33, ${pad.color}18)`,
                  border: `2px solid ${isActive ? pad.light : pad.color + "55"}`,
                  cursor: canClick ? "pointer" : "default",
                }}
              >
                <motion.span
                  animate={{ scale: isActive ? 1.3 : 1 }}
                  transition={{ duration: 0.1 }}
                  className="text-2xl"
                  style={{
                    opacity: isActive ? 1 : 0.5,
                    filter: isActive ? "drop-shadow(0 2px 4px rgba(0,0,0,0.3))" : "grayscale(25%)",
                  }}
                >
                  {pad.emoji}
                </motion.span>
              </motion.button>
            );
          })}
        </div>

        {/* Idle overlay */}
        {phase === "idle" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/85 backdrop-blur-sm rounded-2xl">
            <motion.div animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 1.6, repeat: Infinity }}
              className="text-5xl mb-2">🧠</motion.div>
            <p className="text-base font-black text-gray-800 mb-0.5">Memory Sequence</p>
            <p className="text-xs text-gray-500 mb-4 text-center max-w-[230px]">
              Watch the glowing pattern, then repeat it. It grows by one each round — how far can your memory go?
            </p>
            <motion.button
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={startGame}
              className="px-8 py-3 rounded-2xl text-white font-bold text-sm flex items-center gap-2"
              style={{ background: "linear-gradient(135deg,#7C3AED,#5B21B6)", boxShadow: "0 6px 20px rgba(124,58,237,0.4)" }}
            >
              <Play className="w-4 h-4 fill-white" /> Start
            </motion.button>
            {best > 0 && <p className="text-xs text-gray-400 mt-2">🏆 Best streak: <strong>{best}</strong> levels</p>}
          </div>
        )}

        {/* Wrong / game over overlay */}
        {phase === "wrong" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm rounded-2xl">
            <motion.div initial={{ scale: 0.4 }} animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300 }}
              className="text-5xl mb-1">{level - 1 >= best && best > 0 && level - 1 === best ? "🏆" : "💥"}</motion.div>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Game Over</p>
            <p className="text-3xl font-black mb-0.5" style={{ color: "#7C3AED" }}>Level {Math.max(0, level - 1)}</p>
            <p className="text-sm text-gray-500 mb-3">You remembered {Math.max(0, level - 1)} steps!</p>
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} onClick={startGame}
              className="px-7 py-2.5 rounded-xl text-white font-bold text-sm flex items-center gap-2"
              style={{ background: "linear-gradient(135deg,#7C3AED,#5B21B6)", boxShadow: "0 4px 16px rgba(124,58,237,0.35)" }}>
              <RefreshCw className="w-4 h-4" /> Try Again
            </motion.button>
          </motion.div>
        )}

        {/* Help overlay */}
        <AnimatePresence>
          {showHelp && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowHelp(false)}
              className="absolute inset-0 bg-white/96 backdrop-blur-sm rounded-2xl p-5 flex flex-col gap-2.5 justify-center"
            >
              <p className="text-sm font-black text-gray-800">How to play</p>
              <p className="text-xs text-gray-600">1️⃣ Watch the pads light up in a sequence.</p>
              <p className="text-xs text-gray-600">2️⃣ Tap the pads back in the exact same order.</p>
              <p className="text-xs text-gray-600">3️⃣ Each round adds one more step — and speeds up!</p>
              <p className="text-xs text-gray-600">4️⃣ One wrong tap ends the game. Beat your best!</p>
              <p className="text-xs text-violet-400 mt-1">Tap anywhere to close</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
