"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, Unlock, HelpCircle, RefreshCw, ChevronRight } from "lucide-react";
import { playTap, playBack, playSubmit, playGameWin, playGameLose } from "@/lib/gameSounds";

// ─── types ────────────────────────────────────────────────────────
// Wordle-familiar feedback — instantly understood by everyone:
// 🟩 EXACT = right digit, right position (green)
// 🟨 CLOSE = right digit, wrong position (yellow)
// ⬜ NONE  = digit not in the code (gray)

interface Guess {
  digits: number[];
  bulls: number; // EXACT — right digit, right position
  cows: number;  // CLOSE — right digit, wrong position
}

// Wordle-style feedback palette
const FB = {
  exact: { bg: "#DCFCE7", border: "#22C55E", text: "#15803D", solid: "#22C55E", sq: "🟩" },
  close: { bg: "#FEF9C3", border: "#EAB308", text: "#A16207", solid: "#EAB308", sq: "🟨" },
  none:  { bg: "#F3F4F6", border: "#E5E7EB", text: "#9CA3AF", solid: "#D1D5DB", sq: "⬜" },
};

type Phase = "intro" | "playing" | "won" | "lost";

// ─── helpers ──────────────────────────────────────────────────────

function generateSecret(): number[] {
  const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 4);
}

function evaluate(guess: number[], secret: number[]) {
  let bulls = 0, cows = 0;
  guess.forEach((d, i) => {
    if (d === secret[i]) bulls++;
    else if (secret.includes(d)) cows++;
  });
  return { bulls, cows };
}

function getRating(n: number) {
  if (n <= 2) return { label: "GENIUS! 🧠", color: "#7C3AED" };
  if (n <= 4) return { label: "Sharp Mind! ⭐", color: "#2563EB" };
  if (n <= 6) return { label: "Good Detective! 🔍", color: "#059669" };
  return { label: "Close Call! 😅", color: "#D97706" };
}

const MAX_ATTEMPTS = 8;

// ─── Tutorial ─────────────────────────────────────────────────────

const STEPS = [
  {
    icon: "🔒",
    title: "I've hidden a secret 4-digit code",
    body: "Each digit is unique, chosen from 1 to 9. Your mission: crack it before 8 attempts run out!",
  },
  {
    icon: "💡",
    title: "After every guess, you get clues",
    body: null, // rendered as legend
  },
  {
    icon: "🎓",
    title: "See it in action",
    body: null, // rendered as example
  },
  {
    icon: "🚀",
    title: "Ready? Use logic to narrow it down!",
    body: "Tip: Start with digits spread apart (e.g. 1 3 6 8). Each clue eliminates possibilities fast.",
  },
];

function Tutorial({ onStart }: { onStart: () => void }) {
  const [step, setStep] = useState(0);
  const s = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <div className="p-5 flex flex-col gap-5 min-h-[340px]">
      {/* Step dots */}
      <div className="flex gap-1.5 justify-center">
        {STEPS.map((_, i) => (
          <div key={i} className="w-6 h-1.5 rounded-full transition-all"
            style={{ background: i === step ? "#7C3AED" : i < step ? "#C4B5FD" : "#E5E7EB" }} />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.22 }}
          className="flex-1 flex flex-col items-center gap-4 text-center"
        >
          <span className="text-5xl">{s.icon}</span>
          <p className="text-base font-black text-gray-800">{s.title}</p>

          {/* Step 0 — plain text */}
          {step === 0 && (
            <p className="text-sm text-gray-500 max-w-[260px]">{s.body}</p>
          )}

          {/* Step 1 — legend */}
          {step === 1 && (
            <div className="flex flex-col gap-2.5 w-full max-w-[280px]">
              {[
                { color: FB.exact.text, bg: FB.exact.bg, border: FB.exact.border, label: "Right digit, right position", emoji: "🟩 EXACT" },
                { color: FB.close.text, bg: FB.close.bg, border: FB.close.border, label: "Right digit, wrong position", emoji: "🟨 CLOSE" },
                { color: FB.none.text, bg: FB.none.bg, border: FB.none.border, label: "Digit not in the code", emoji: "⬜ NONE" },
              ].map(({ bg, border, color, label, emoji }) => (
                <div key={emoji} className="flex items-center gap-3 px-3 py-2 rounded-xl"
                  style={{ background: bg, border: `1px solid ${border}` }}>
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm"
                    style={{ background: bg, color, border: `1.5px solid ${border}` }}>5</div>
                  <div className="text-left">
                    <p className="text-xs font-bold" style={{ color }}>{emoji}</p>
                    <p className="text-xs text-gray-500">{label}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Step 2 — animated example */}
          {step === 2 && (
            <div className="w-full max-w-[300px]">
              <div className="text-xs text-gray-400 mb-2">Secret: <strong className="text-gray-600">4  2  7  1</strong> (hidden!)</div>
              <ExampleRow guess={[4, 5, 1, 8]} secret={[4, 2, 7, 1]} />
              <div className="text-xs text-gray-500 mt-2 space-y-0.5">
                <p>🟩 <strong>4</strong> is <strong className="text-green-600">EXACT</strong> — correct &amp; in position 1</p>
                <p>🟨 <strong>1</strong> is <strong className="text-yellow-600">CLOSE</strong> — in the code, wrong spot</p>
                <p>⬜ <strong>5</strong> and <strong>8</strong> are not in the code</p>
              </div>
            </div>
          )}

          {/* Step 3 — tips */}
          {step === 3 && (
            <p className="text-sm text-gray-500 max-w-[260px]">{s.body}</p>
          )}
        </motion.div>
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={isLast ? onStart : () => setStep((s) => s + 1)}
        className="w-full h-11 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2"
        style={{ background: "linear-gradient(135deg,#7C3AED,#5B21B6)", boxShadow: "0 4px 14px rgba(124,58,237,0.35)" }}
      >
        {isLast ? (
          <><Unlock className="w-4 h-4" /> Start Cracking!</>
        ) : (
          <>Next <ChevronRight className="w-4 h-4" /></>
        )}
      </motion.button>
    </div>
  );
}

// Animated example row for tutorial
function ExampleRow({ guess, secret }: { guess: number[]; secret: number[] }) {
  const { bulls, cows } = evaluate(guess, secret);
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-gray-200"
    >
      <div className="flex gap-1.5">
        {guess.map((d, i) => {
          const isBull = d === secret[i];
          const isCow = !isBull && secret.includes(d);
          const c = isBull ? FB.exact : isCow ? FB.close : FB.none;
          return (
            <div key={i} className="w-9 h-9 rounded-lg flex items-center justify-center text-sm font-black"
              style={{ background: c.bg, color: c.text, border: `1.5px solid ${c.border}` }}>
              {d}
            </div>
          );
        })}
      </div>
      <div className="flex gap-1 ml-auto">
        {Array.from({ length: 4 }, (_, j) => (
          <div key={j} className="w-3.5 h-3.5 rounded-sm"
            style={{ background: j < bulls ? FB.exact.solid : j < bulls + cows ? FB.close.solid : FB.none.solid }} />
        ))}
      </div>
      <span className="text-xs text-gray-500 w-12 text-right font-medium">
        {bulls}🟩 {cows}🟨
      </span>
    </motion.div>
  );
}

// ─── Main component ───────────────────────────────────────────────

export default function LuckyCodeBreaker({ soundEnabled = true }: { soundEnabled?: boolean }) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [secret, setSecret] = useState<number[]>([]);
  const [current, setCurrent] = useState<number[]>([]);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [showHelp, setShowHelp] = useState(false);
  const [bestScore, setBestScore] = useState<number | null>(null);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    const bs = localStorage.getItem("lcb_best");
    if (bs) setBestScore(parseInt(bs, 10));
    // Skip intro if already played
    if (localStorage.getItem("lcb_seen")) {
      const s = generateSecret();
      setSecret(s);
      setPhase("playing");
    }
  }, []);

  const startGame = () => {
    localStorage.setItem("lcb_seen", "1");
    const s = generateSecret();
    setSecret(s);
    setPhase("playing");
  };

  const restart = () => {
    const s = generateSecret();
    setSecret(s);
    setCurrent([]);
    setGuesses([]);
    setPhase("playing");
    setShowHelp(false);
  };

  const addDigit = useCallback((d: number) => {
    setCurrent((prev) => {
      if (prev.length >= 4 || prev.includes(d)) return prev;
      playTap(soundEnabled, 540 + prev.length * 70);
      return [...prev, d];
    });
  }, [soundEnabled]);

  const removeDigit = useCallback(() => {
    setCurrent((prev) => {
      if (prev.length > 0) playBack(soundEnabled);
      return prev.slice(0, -1);
    });
  }, [soundEnabled]);

  const submitGuess = useCallback(() => {
    if (current.length !== 4 || phase !== "playing") return;
    const { bulls, cows } = evaluate(current, secret);
    const g: Guess = { digits: [...current], bulls, cows };
    const next = [...guesses, g];
    setGuesses(next);
    setCurrent([]);

    if (bulls === 4) {
      const n = next.length;
      const prev = parseInt(localStorage.getItem("lcb_best") || "999", 10);
      if (n < prev) { localStorage.setItem("lcb_best", String(n)); setBestScore(n); }
      setPhase("won");
      playGameWin(soundEnabled);
    } else if (next.length >= MAX_ATTEMPTS) {
      setPhase("lost");
      playGameLose(soundEnabled);
    } else {
      playSubmit(soundEnabled, bulls);
    }
  }, [current, guesses, phase, secret, soundEnabled]);

  // Keyboard support
  useEffect(() => {
    if (phase !== "playing" || showHelp) return;
    const handler = (e: KeyboardEvent) => {
      const n = parseInt(e.key);
      if (n >= 1 && n <= 9) addDigit(n);
      else if (e.key === "Backspace") removeDigit();
      else if (e.key === "Enter") {
        if (current.length === 4) submitGuess();
        else { setShake(true); setTimeout(() => setShake(false), 500); }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [phase, showHelp, current, addDigit, removeDigit, submitGuess]);

  const rating = getRating(guesses.length);
  const isGameOver = phase === "won" || phase === "lost";

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {phase === "won" ? <Unlock className="w-4 h-4 text-green-500" /> : <Lock className="w-4 h-4 text-violet-500" />}
          <h3 className="text-sm font-black text-gray-800">Lucky Code Breaker</h3>
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Crack the Code</span>
        </div>
        <div className="flex items-center gap-2">
          {bestScore !== null && (
            <span className="text-xs text-gray-400">🏆 Best: <strong className="text-violet-600">{bestScore}</strong></span>
          )}
          {phase === "playing" && (
            <button onClick={() => setShowHelp((v) => !v)}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-violet-500 hover:bg-violet-50 transition-all">
              <HelpCircle className="w-4 h-4" />
            </button>
          )}
          {isGameOver && (
            <button onClick={restart}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-violet-600 bg-violet-50 hover:bg-violet-100 border border-violet-100 transition-all">
              <RefreshCw className="w-3 h-3" /> New code
            </button>
          )}
        </div>
      </div>

      {/* Game card */}
      <div className="relative rounded-2xl overflow-hidden"
        style={{ background: "linear-gradient(135deg,#FAFAFA,#F5F3FF)", border: "1.5px solid rgba(124,58,237,0.1)" }}>

        {/* ── INTRO ── */}
        {phase === "intro" && <Tutorial onStart={startGame} />}

        {/* ── PLAYING / RESULT ── */}
        {phase !== "intro" && (
          <div className="p-4 flex flex-col gap-3">

            {/* Attempt progress bar */}
            <div className="flex items-center gap-2">
              <div className="flex gap-1 flex-1">
                {Array.from({ length: MAX_ATTEMPTS }, (_, i) => {
                  const g = guesses[i];
                  return (
                    <motion.div key={i}
                      animate={{ scaleX: g ? 1 : 0.6 }}
                      className="flex-1 h-2 rounded-full"
                      style={{
                        background: g
                          ? g.bulls === 4 ? "#059669"
                          : i === guesses.length - 1 && phase === "lost" ? "#DC2626"
                          : "#7C3AED"
                          : "#E5E7EB",
                        opacity: g ? 1 : 0.5,
                      }} />
                  );
                })}
              </div>
              <span className="text-xs text-gray-400 font-medium flex-shrink-0">
                {guesses.length}/{MAX_ATTEMPTS}
              </span>
            </div>

            {/* Legend / hint bar — always visible so feedback chips make sense */}
            <div className="flex items-center justify-center gap-2 flex-wrap px-3 py-2 rounded-xl bg-white/70 border border-violet-100">
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-sm flex-shrink-0" style={{ background: FB.exact.solid }} />
                <span className="text-xs text-gray-600"><strong className="text-green-600">EXACT</strong> right spot</span>
              </div>
              <span className="text-gray-200">·</span>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-sm flex-shrink-0" style={{ background: FB.close.solid }} />
                <span className="text-xs text-gray-600"><strong className="text-yellow-600">CLOSE</strong> wrong spot</span>
              </div>
              <span className="text-gray-200">·</span>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-sm flex-shrink-0" style={{ background: FB.none.solid }} />
                <span className="text-xs text-gray-500">not in code</span>
              </div>
            </div>

            {/* Guess history */}
            <div className="space-y-1.5 min-h-[80px] max-h-[240px] overflow-y-auto pr-0.5">
              <AnimatePresence initial={false}>
                {guesses.map((g, idx) => {
                  const isLatest = idx === guesses.length - 1;
                  return (
                    <motion.div key={idx}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2 }}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border"
                      style={{
                        borderColor: isLatest && g.bulls === 4 ? "#86EFAC"
                          : isLatest && phase === "lost" ? "#FCA5A5"
                          : "#F3F4F6",
                      }}
                    >
                      {/* Digit boxes — highlight only after game over */}
                      <div className="flex gap-1">
                        {g.digits.map((d, di) => {
                          const isBull = isGameOver && d === secret[di];
                          const isCow = isGameOver && !isBull && secret.includes(d);
                          const c = isBull ? FB.exact : isCow ? FB.close : FB.none;
                          return (
                            <div key={di}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black"
                              style={{
                                background: isGameOver ? c.bg : "#F3F4F6",
                                color: isGameOver ? c.text : "#6B7280",
                                border: `1.5px solid ${isGameOver ? c.border : "#E5E7EB"}`,
                              }}>
                              {d}
                            </div>
                          );
                        })}
                      </div>

                      {/* Feedback chips — clear labeled counts (Bull / Cow) */}
                      <div className="flex gap-1.5 ml-auto items-center flex-shrink-0">
                        {g.bulls > 0 && (
                          <span className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold"
                            style={{ background: FB.exact.bg, color: FB.exact.text, border: `1px solid ${FB.exact.border}` }}>
                            🟩 {g.bulls} Exact
                          </span>
                        )}
                        {g.cows > 0 && (
                          <span className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold"
                            style={{ background: FB.close.bg, color: FB.close.text, border: `1px solid ${FB.close.border}` }}>
                            🟨 {g.cows} Close
                          </span>
                        )}
                        {g.bulls === 0 && g.cows === 0 && (
                          <span className="px-2 py-1 rounded-lg text-xs font-semibold"
                            style={{ background: FB.none.bg, color: FB.none.text, border: `1px solid ${FB.none.border}` }}>
                            ⬜ None match
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {guesses.length === 0 && phase === "playing" && (
                <div className="text-center py-6 text-xs text-gray-400">
                  Make your first guess below 👇
                </div>
              )}
            </div>

            {/* ── Current input (playing only) ── */}
            {phase === "playing" && (
              <>
                {/* 4 digit slots — 3D raised tiles */}
                <motion.div
                  animate={shake ? { x: [-6, 6, -6, 6, 0] } : {}}
                  transition={{ duration: 0.35 }}
                  className="flex gap-2.5 justify-center py-1"
                  style={{ perspective: "600px" }}
                >
                  {[0, 1, 2, 3].map((i) => {
                    const filled = current[i] !== undefined;
                    return (
                      <motion.div
                        key={`${i}-${current[i] ?? "empty"}`}
                        initial={filled ? { rotateX: -90, scale: 0.7 } : false}
                        animate={{ rotateX: 0, scale: 1 }}
                        transition={{ type: "spring", stiffness: 420, damping: 20 }}
                        className="w-13 h-16 rounded-xl flex items-center justify-center text-2xl font-black"
                        style={{
                          width: 52, height: 60,
                          transformStyle: "preserve-3d",
                          background: filled
                            ? "linear-gradient(160deg,#8B5CF6,#6D28D9)"
                            : "linear-gradient(160deg,#FFFFFF,#F3F0FB)",
                          color: filled ? "white" : "#D1D5DB",
                          border: `2px solid ${filled ? "#5B21B6" : "#E5E7EB"}`,
                          boxShadow: filled
                            ? "0 6px 0 #4C1D95, 0 10px 18px rgba(124,58,237,0.4), inset 0 1px 2px rgba(255,255,255,0.4)"
                            : "0 4px 0 #E5E7EB, 0 6px 10px rgba(0,0,0,0.06), inset 0 1px 2px rgba(255,255,255,0.8)",
                          textShadow: filled ? "0 1px 2px rgba(0,0,0,0.25)" : "none",
                        }}
                      >
                        {filled ? current[i] : <span className="text-gray-200">•</span>}
                      </motion.div>
                    );
                  })}
                </motion.div>

                {/* Number pad 1-9 — physical 3D keys */}
                <div className="grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
                    const isUsed = current.includes(d);
                    const isFull = current.length >= 4;
                    const disabled = isUsed || isFull;
                    return (
                      <motion.button key={d}
                        whileTap={!disabled ? { y: 4, boxShadow: "0 1px 0 #C4B5FD, 0 1px 3px rgba(0,0,0,0.1)" } : {}}
                        onClick={() => addDigit(d)}
                        disabled={disabled}
                        className="h-12 rounded-xl text-lg font-black transition-colors"
                        style={{
                          background: isUsed
                            ? "linear-gradient(160deg,#EDE9FE,#DDD6FE)"
                            : isFull
                            ? "#F3F4F6"
                            : "linear-gradient(160deg,#FFFFFF,#F8F7FC)",
                          color: isUsed ? "#A78BFA" : isFull ? "#D1D5DB" : "#4C1D95",
                          border: "none",
                          boxShadow: disabled
                            ? "0 2px 0 #E5E7EB"
                            : "0 4px 0 #C4B5FD, 0 6px 10px rgba(124,58,237,0.15), inset 0 1px 1px rgba(255,255,255,0.9)",
                          cursor: disabled ? "default" : "pointer",
                        }}>
                        {d}
                      </motion.button>
                    );
                  })}
                </div>

                {/* Action buttons */}
                <div className="flex gap-2">
                  <button onClick={removeDigit} disabled={current.length === 0}
                    className="flex-1 h-11 rounded-xl text-sm font-semibold text-gray-500 bg-white border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition-all">
                    ← Back
                  </button>
                  <motion.button
                    whileHover={current.length === 4 ? { scale: 1.02 } : {}}
                    whileTap={current.length === 4 ? { scale: 0.97 } : {}}
                    onClick={current.length === 4 ? submitGuess : () => { setShake(true); setTimeout(() => setShake(false), 400); }}
                    className="flex-[2] h-11 rounded-xl text-sm font-bold text-white transition-all"
                    style={{
                      background: current.length === 4
                        ? "linear-gradient(135deg,#7C3AED,#5B21B6)"
                        : "#D1D5DB",
                      boxShadow: current.length === 4 ? "0 3px 12px rgba(124,58,237,0.38)" : "none",
                    }}>
                    {current.length === 4 ? "Guess! 🔍" : `Pick ${4 - current.length} more digit${4 - current.length > 1 ? "s" : ""}`}
                  </motion.button>
                </div>

                <p className="text-center text-xs text-gray-300">
                  Keyboard: type digits · Backspace · Enter
                </p>
              </>
            )}

            {/* ── WON ── */}
            {phase === "won" && (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 300 }}
                className="rounded-2xl p-5 text-center"
                style={{ background: "linear-gradient(135deg,rgba(124,58,237,0.08),rgba(124,58,237,0.04))", border: "1.5px solid rgba(124,58,237,0.2)" }}>
                <div className="text-4xl mb-2">🔓</div>
                <p className="text-xl font-black text-gray-900 mb-0.5">Code Cracked!</p>
                <p className="text-sm text-gray-500 mb-1">Solved in <strong>{guesses.length}</strong> attempt{guesses.length > 1 ? "s" : ""}</p>
                <p className="text-base font-bold mb-3" style={{ color: rating.color }}>{rating.label}</p>
                {/* Show the code — all green = fully cracked (Wordle win feel) */}
                <div className="flex gap-1.5 justify-center mb-3">
                  {secret.map((d, i) => (
                    <motion.div key={i}
                      initial={{ rotateX: -90 }}
                      animate={{ rotateX: 0 }}
                      transition={{ delay: 0.1 + i * 0.08, type: "spring", stiffness: 300 }}
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-black text-white"
                      style={{ background: `linear-gradient(160deg,#22C55E,#16A34A)`, boxShadow: "0 4px 0 #15803D" }}>
                      {d}
                    </motion.div>
                  ))}
                </div>
                <button onClick={restart}
                  className="px-6 py-2.5 rounded-xl text-sm font-bold text-white"
                  style={{ background: "linear-gradient(135deg,#7C3AED,#5B21B6)", boxShadow: "0 4px 12px rgba(124,58,237,0.35)" }}>
                  🔒 Try a new code
                </button>
              </motion.div>
            )}

            {/* ── LOST ── */}
            {phase === "lost" && (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                className="rounded-2xl p-5 text-center"
                style={{ background: "#FFF5F5", border: "1.5px solid #FECACA" }}>
                <div className="text-4xl mb-2">💔</div>
                <p className="text-base font-black text-gray-800 mb-1">The code survived!</p>
                <p className="text-xs text-gray-500 mb-2">The secret was:</p>
                <div className="flex gap-1.5 justify-center mb-3">
                  {secret.map((d, i) => (
                    <div key={i} className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-black text-white"
                      style={{ background: "#DC2626" }}>{d}</div>
                  ))}
                </div>
                <button onClick={restart}
                  className="px-6 py-2.5 rounded-xl text-sm font-bold text-white"
                  style={{ background: "linear-gradient(135deg,#7C3AED,#5B21B6)" }}>
                  🔒 Try again
                </button>
              </motion.div>
            )}
          </div>
        )}

        {/* ── Help overlay ── */}
        <AnimatePresence>
          {showHelp && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHelp(false)}
              className="absolute inset-0 bg-white/96 backdrop-blur-sm rounded-2xl p-5 flex flex-col gap-3"
            >
              <p className="text-sm font-black text-gray-800">How to play</p>
              {[
                { dot: FB.exact.solid, text: "🟩 Exact — right digit, right position" },
                { dot: FB.close.solid, text: "🟨 Close — right digit, wrong position" },
                { dot: FB.none.solid, text: "⬜ None — digit not in the code" },
              ].map(({ dot, text }) => (
                <div key={text} className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full flex-shrink-0" style={{ background: dot }} />
                  <span className="text-xs text-gray-600">{text}</span>
                </div>
              ))}
              <p className="text-xs text-gray-400 mt-1">Secret has 4 unique digits (1-9). You have 8 tries.</p>
              <p className="text-xs text-violet-400 mt-auto">Tap anywhere to close</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
