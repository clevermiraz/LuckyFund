"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Volume2, VolumeX, Maximize, Minimize, Zap, Music2 } from "lucide-react";
import GlobeMachine from "@/components/luckyspin/GlobeMachine";
import ParticipantPanel from "@/components/luckyspin/ParticipantPanel";
import WinnerReveal from "@/components/luckyspin/WinnerReveal";
import HistoryLog from "@/components/luckyspin/HistoryLog";
import PredictionGame from "@/components/luckyspin/PredictionGame";
import LuckyCodeBreaker from "@/components/luckyspin/LuckyCodeBreaker";
import MemorySequence from "@/components/luckyspin/MemorySequence";
import { CelebType } from "@/components/luckyspin/Celebration";
import { Participant, DrawRecord, GlobeState } from "@/lib/types";
import { generateId } from "@/lib/utils";
import { TOTAL_MUSIC_TRACKS } from "@/lib/banglaMusic";

const DEFAULT_COLORS = [
  "#7C3AED", "#2563EB", "#059669", "#D97706",
  "#DC2626", "#0891B2", "#C2410C", "#BE185D",
];
const DEFAULT_NAMES = ["Miraz", "Likhon", "Tajkir", "Johir", "Shihab", "Rabbi", "Habib", "Shahriar"];
const DEFAULT_PARTICIPANTS: Participant[] = DEFAULT_NAMES.map((name, i) => ({
  id: generateId(), name, color: DEFAULT_COLORS[i],
}));

const CELEB_TYPES: CelebType[] = ["confetti", "fireworks", "stars", "emoji", "coins"];

const LUCKY_TIPS = [
  "🌟 Your lucky color today is Violet!",
  "🎯 Trust your first instinct — it's usually right.",
  "🔮 Big opportunities come to those who stay patient.",
  "⚡ Today is a powerful day for taking risks.",
  "🏆 Fortune favors the bold. Go for it!",
  "✨ Positive energy attracts positive outcomes.",
  "🎲 The luckiest people are those who show up.",
];

const TRACK_NAMES = [
  "🎵 Baul Folk",
  "🎵 Rabindra Style",
  "🎵 Bhatiali River",
  "🎵 Bihu Festival",
  "🎵 Happy Jingle",
];

export default function Home() {
  const [participants, setParticipants] = useState<Participant[]>(DEFAULT_PARTICIPANTS);
  const [winner, setWinner] = useState<Participant | null>(null);
  const [history, setHistory] = useState<DrawRecord[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [globeState, setGlobeState] = useState<GlobeState>("idle");
  const [activeTab, setActiveTab] = useState<"draw" | "game">("draw");
  const [activeGame, setActiveGame] = useState<"code" | "memory">("code");

  // Celebration
  const [celebType, setCelebType] = useState<CelebType>("confetti");
  const lastCelebRef = useRef<CelebType | null>(null);

  // Music
  const [musicTrack, setMusicTrack] = useState(0);
  const [showTrackToast, setShowTrackToast] = useState(false);
  const trackToastRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Prediction
  const [prediction, setPrediction] = useState<string | null>(null);
  const [predResult, setPredResult] = useState<"correct" | "wrong" | null>(null);
  const [streak, setStreak] = useState(0);

  // Engagement
  const [visitCount, setVisitCount] = useState(0);
  const luckyTip = useRef(LUCKY_TIPS[Math.floor(Math.random() * LUCKY_TIPS.length)]).current;

  useEffect(() => {
    const saved = localStorage.getItem("ls_streak");
    if (saved) setStreak(parseInt(saved, 10));
    const visits = parseInt(localStorage.getItem("ls_visits") || "0", 10) + 1;
    setVisitCount(visits);
    localStorage.setItem("ls_visits", String(visits));
  }, []);

  const pickCelebration = (): CelebType => {
    const avail = CELEB_TYPES.filter((t) => t !== lastCelebRef.current);
    const pick = avail[Math.floor(Math.random() * avail.length)];
    lastCelebRef.current = pick;
    return pick;
  };

  const advanceTrack = () => {
    const next = (musicTrack + 1) % TOTAL_MUSIC_TRACKS;
    setMusicTrack(next);
    setShowTrackToast(true);
    clearTimeout(trackToastRef.current);
    trackToastRef.current = setTimeout(() => setShowTrackToast(false), 2200);
    return next;
  };

  const handleWinner = useCallback((w: Participant) => {
    setCelebType(pickCelebration());
    setWinner(w);
    setHistory((prev) => [
      { id: generateId(), winner: w, timestamp: new Date(), position: prev.length + 1 },
      ...prev,
    ]);
    if (prediction !== null) {
      const correct = prediction === w.id;
      setPredResult(correct ? "correct" : "wrong");
      setStreak((s) => {
        const next = correct ? s + 1 : 0;
        localStorage.setItem("ls_streak", String(next));
        return next;
      });
    }
  }, [prediction]);

  const handlePickAgain = () => {
    setWinner(null); setPrediction(null); setPredResult(null); setGlobeState("idle");
  };
  const handleRemoveAndDraw = () => {
    if (!winner) return;
    setParticipants((prev) => prev.filter((p) => p.id !== winner.id));
    setWinner(null); setPrediction(null); setPredResult(null); setGlobeState("idle");
  };
  const handleReset = () => {
    setWinner(null); setParticipants(DEFAULT_PARTICIPANTS);
    setHistory([]); setPrediction(null); setPredResult(null); setGlobeState("idle");
  };
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setFullscreen(false)).catch(() => {});
    }
  };

  const isAnimating = globeState === "drawing" || globeState === "selected";

  return (
    <div
      className="min-h-screen"
      style={{
        background:
          "radial-gradient(ellipse 90% 60% at 50% 0%, rgba(167,139,250,0.12) 0%, transparent 60%), radial-gradient(ellipse 60% 40% at 0% 100%, rgba(167,139,250,0.08) 0%, transparent 55%), #F8F7FF",
      }}
    >
      {/* Floating 3D shapes */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {[
          { color: "#7C3AED", top: "6%", left: "4%", w: 80, delay: 0, rx: 15, ry: -20 },
          { color: "#2563EB", top: "20%", right: "5%", w: 56, delay: 3, rx: -10, ry: 25 },
          { color: "#059669", bottom: "22%", left: "6%", w: 64, delay: 6, rx: 20, ry: 10 },
          { color: "#D97706", bottom: "10%", right: "8%", w: 48, delay: 9, rx: -15, ry: -18 },
        ].map((s, i) => (
          <motion.div
            key={i}
            animate={{ y: [0, i % 2 === 0 ? -25 : 20, 0], rotate: [0, i % 2 === 0 ? 8 : -8, 0] }}
            transition={{ duration: 14 + i * 3, repeat: Infinity, ease: "easeInOut", delay: s.delay }}
            className="absolute rounded-2xl opacity-[0.055]"
            style={{
              background: s.color, width: s.w, height: s.w,
              top: s.top, left: (s as { left?: string }).left,
              right: (s as { right?: string }).right,
              bottom: (s as { bottom?: string }).bottom,
              transform: `perspective(500px) rotateX(${s.rx}deg) rotateY(${s.ry}deg)`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <header className="px-6 py-3.5 border-b border-gray-100/80">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{
                  background: "linear-gradient(135deg, #7C3AED, #5B21B6)",
                  boxShadow: "0 4px 16px rgba(124,58,237,0.35), inset 0 1px 0 rgba(255,255,255,0.2)",
                }}
              >
                <Zap className="w-[18px] h-[18px] text-white fill-white" />
              </div>
              <div>
                <h1 className="text-lg font-black text-gray-900 tracking-tight leading-none">LuckySpin</h1>
                <p className="text-xs text-gray-400 font-medium hidden sm:block mt-0.5">Crystal Ball Lottery</p>
              </div>
            </div>

            {/* Lucky tip */}
            <div className="hidden md:flex flex-1 max-w-xs items-center gap-2 bg-violet-50 border border-violet-100 rounded-full px-3 py-1.5 overflow-hidden">
              <p className="text-xs text-violet-600 font-medium truncate">{luckyTip}</p>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Music track */}
              <button
                onClick={() => { if (!isAnimating) advanceTrack(); }}
                disabled={isAnimating}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-violet-500 bg-violet-50 hover:bg-violet-100 border border-violet-100 transition-all disabled:opacity-40"
                title="Change music track"
              >
                <Music2 className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">{TRACK_NAMES[musicTrack]}</span>
                <span className="lg:hidden">{musicTrack + 1}/{TOTAL_MUSIC_TRACKS}</span>
              </button>
              <button
                onClick={() => setSoundEnabled((v) => !v)}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-violet-600 hover:bg-violet-50 transition-all"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                onClick={toggleFullscreen}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-violet-600 hover:bg-violet-50 transition-all"
              >
                {fullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        {/* Track toast */}
        <AnimatePresence>
          {showTrackToast && (
            <motion.div
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-sm font-semibold text-white shadow-lg flex items-center gap-2"
              style={{ background: "linear-gradient(135deg,#7C3AED,#5B21B6)" }}
            >
              <Music2 className="w-3.5 h-3.5" />
              Now playing: {TRACK_NAMES[musicTrack]}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main */}
        <main className="flex-1 px-4 pb-8 pt-4">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start">

              {/* ── Left column ── */}
              <div className="flex flex-col gap-4">

                {/* Tab bar */}
                <div className="flex gap-1 p-1 bg-white rounded-2xl border border-gray-100 shadow-sm w-fit">
                  {[
                    { key: "draw",  label: "🔮 Draw",         badge: false },
                    { key: "game",  label: "🧠 Brain Game",   badge: true  },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key as "draw" | "game")}
                      className="relative px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                      style={{
                        background: activeTab === tab.key
                          ? "linear-gradient(135deg, #7C3AED, #5B21B6)"
                          : "transparent",
                        color: activeTab === tab.key ? "white" : "#6B7280",
                        boxShadow: activeTab === tab.key ? "0 2px 12px rgba(124,58,237,0.3)" : "none",
                      }}
                    >
                      {tab.label}
                      {tab.badge && activeTab !== "game" && (
                        <motion.span
                          animate={{ scale: [1, 1.25, 1] }}
                          transition={{ duration: 1.8, repeat: Infinity }}
                          className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-white flex items-center justify-center font-black shadow"
                          style={{ fontSize: 9 }}
                        >
                          🎮
                        </motion.span>
                      )}
                    </button>
                  ))}
                </div>

                <AnimatePresence mode="wait">
                  {activeTab === "draw" ? (
                    <motion.div
                      key="draw"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col gap-4"
                    >
                      {/* Globe card */}
                      <div
                        className="rounded-3xl overflow-hidden"
                        style={{
                          background: "white",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.04), 0 20px 60px rgba(124,58,237,0.1)",
                          border: "1px solid rgba(124,58,237,0.08)",
                        }}
                      >
                        <div className="px-6 pt-5 pb-4 flex items-center justify-between border-b border-gray-50">
                          <div>
                            <div className="flex items-center gap-2 mb-0.5">
                              <motion.div
                                animate={{ scale: isAnimating ? [1, 1.4, 1] : 1 }}
                                transition={{ duration: 0.6, repeat: isAnimating ? Infinity : 0 }}
                                className="w-2 h-2 rounded-full bg-violet-500"
                              />
                              <h2 className="text-sm font-bold text-gray-800">Crystal Globe</h2>
                            </div>
                            <p className="text-xs text-gray-400 pl-4">
                              {isAnimating ? `✨ Drawing · ${TRACK_NAMES[musicTrack]}` : `${participants.length} orbs floating`}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-violet-500 bg-violet-50 px-2.5 py-1 rounded-full border border-violet-100">
                            {participants.length} participants
                          </span>
                        </div>

                        <div className="py-4 flex justify-center">
                          <GlobeMachine
                            participants={participants}
                            onWinner={handleWinner}
                            soundEnabled={soundEnabled}
                            globeState={globeState}
                            setGlobeState={(s) => {
                              if (s === "drawing") advanceTrack();
                              setGlobeState(s);
                            }}
                            musicTrack={musicTrack}
                          />
                        </div>

                        <div className="px-6 pb-5 flex items-center justify-center gap-6">
                          {[
                            { icon: "🔮", label: "Physics simulation" },
                            { icon: "🎲", label: "Cryptographic random" },
                            { icon: "✨", label: "Equal probability" },
                          ].map(({ icon, label }) => (
                            <div key={label} className="flex items-center gap-1.5 text-xs text-gray-400">
                              <span>{icon}</span><span>{label}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Prediction game */}
                      {participants.length >= 2 && (
                        <PredictionGame
                          participants={participants}
                          prediction={prediction}
                          onPredict={setPrediction}
                          result={predResult}
                          streak={streak}
                          correctName={winner?.name ?? null}
                          disabled={isAnimating}
                        />
                      )}

                      {/* History */}
                      <div
                        className="rounded-2xl p-4 flex flex-col"
                        style={{
                          background: "white",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.05)",
                          border: "1px solid rgba(0,0,0,0.05)",
                          height: 240,
                        }}
                      >
                        <HistoryLog history={history} onClear={() => setHistory([])} />
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="game"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col gap-4"
                    >
                      {/* Game card */}
                      <div
                        className="rounded-3xl p-5"
                        style={{
                          background: "white",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.04), 0 20px 60px rgba(124,58,237,0.1)",
                          border: "1px solid rgba(124,58,237,0.08)",
                        }}
                      >
                        {/* promo strip */}
                        <div
                          className="rounded-2xl px-4 py-3 mb-4 flex items-center justify-between"
                          style={{ background: "linear-gradient(135deg,#7C3AED,#5B21B6,#4F46E5)" }}
                        >
                          <div>
                            <p className="text-white font-black text-sm">
                              {activeGame === "code" ? "🧠 Lucky Code Breaker" : "🎵 Memory Sequence"}
                            </p>
                            <p className="text-white/65 text-xs mt-0.5">
                              {activeGame === "code"
                                ? "Crack the 4-digit code with logic!"
                                : "Watch, remember & repeat the pattern!"}
                            </p>
                          </div>
                          <motion.div
                            animate={{ rotate: [0, 10, -10, 0] }}
                            transition={{ duration: 3, repeat: Infinity }}
                            className="text-3xl"
                          >
                            {activeGame === "code" ? "🔒" : "🎼"}
                          </motion.div>
                        </div>

                        {/* Game switcher */}
                        <div className="flex gap-1.5 p-1 mb-4 rounded-xl bg-gray-100">
                          {[
                            { key: "code", label: "🔒 Code Breaker", sub: "Logic" },
                            { key: "memory", label: "🎵 Memory", sub: "Recall" },
                          ].map((g) => (
                            <button
                              key={g.key}
                              onClick={() => setActiveGame(g.key as "code" | "memory")}
                              className="flex-1 py-2 rounded-lg text-sm font-bold transition-all"
                              style={{
                                background: activeGame === g.key ? "white" : "transparent",
                                color: activeGame === g.key ? "#7C3AED" : "#9CA3AF",
                                boxShadow: activeGame === g.key ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                              }}
                            >
                              {g.label}
                            </button>
                          ))}
                        </div>

                        <AnimatePresence mode="wait">
                          <motion.div
                            key={activeGame}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2 }}
                          >
                            {activeGame === "code"
                              ? <LuckyCodeBreaker soundEnabled={soundEnabled} />
                              : <MemorySequence soundEnabled={soundEnabled} />}
                          </motion.div>
                        </AnimatePresence>
                      </div>

                      {/* Stats */}
                      <div
                        className="rounded-2xl p-4"
                        style={{
                          background: "white",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.05)",
                          border: "1px solid rgba(0,0,0,0.05)",
                        }}
                      >
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Your Lucky Stats</p>
                        <div className="grid grid-cols-3 gap-3">
                          {[
                            { label: "Visits", value: visitCount, icon: "👁️", color: "#7C3AED" },
                            { label: "Pred. Streak", value: streak, icon: "🔥", color: "#DC2626" },
                            { label: "Draws", value: history.length, icon: "🏆", color: "#D97706" },
                          ].map(({ label, value, icon, color }) => (
                            <div key={label} className="rounded-xl p-3 text-center"
                              style={{ background: `${color}08`, border: `1px solid ${color}20` }}>
                              <div className="text-xl mb-0.5">{icon}</div>
                              <p className="text-xl font-black" style={{ color }}>{value}</p>
                              <p className="text-xs text-gray-400">{label}</p>
                            </div>
                          ))}
                        </div>
                        <div className="mt-3">
                          <div className="flex justify-between mb-1">
                            <p className="text-xs font-semibold text-gray-600">🍀 Luck Meter</p>
                            <p className="text-xs font-bold text-violet-600">
                              {Math.min(100, 20 + visitCount * 8 + streak * 15)}%
                            </p>
                          </div>
                          <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                            <motion.div
                              className="h-full rounded-full"
                              style={{ background: "linear-gradient(90deg,#7C3AED,#EC4899,#F59E0B)" }}
                              initial={{ width: "20%" }}
                              animate={{ width: `${Math.min(100, 20 + visitCount * 8 + streak * 15)}%` }}
                              transition={{ duration: 1.5, ease: "easeOut" }}
                            />
                          </div>
                          <p className="text-xs text-gray-400 mt-1">
                            {streak > 2 ? "🔥 Hot streak! Keep going!" : "Draw more to raise your luck!"}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* ── Right column ── */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, delay: 0.15 }}
                className="rounded-3xl p-5 lg:sticky lg:top-5"
                style={{
                  background: "white",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.04), 0 12px 40px rgba(0,0,0,0.07)",
                  border: "1px solid rgba(0,0,0,0.06)",
                  height: "calc(100vh - 100px)",
                  maxHeight: 700,
                }}
              >
                <ParticipantPanel
                  participants={participants}
                  onChange={setParticipants}
                  disabled={isAnimating}
                />
              </motion.div>
            </div>
          </div>
        </main>
      </div>

      <WinnerReveal
        winner={winner}
        drawCount={history.length}
        celebType={celebType}
        prediction={prediction}
        streak={streak}
        soundEnabled={soundEnabled}
        onPickAgain={handlePickAgain}
        onRemoveAndDraw={handleRemoveAndDraw}
        onReset={handleReset}
      />
    </div>
  );
}
