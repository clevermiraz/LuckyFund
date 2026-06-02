"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw, UserMinus, RefreshCw } from "lucide-react";
import Celebration, { CelebType } from "./Celebration";
import { Participant } from "@/lib/types";
import { getInitials, hexWithAlpha, lightenColor } from "@/lib/utils";
import { playWinnerCelebration } from "@/lib/banglaMusic";

interface Props {
  winner: Participant | null;
  drawCount: number;
  celebType: CelebType;
  prediction: string | null;
  streak: number;
  soundEnabled: boolean;
  onPickAgain: () => void;
  onRemoveAndDraw: () => void;
  onReset: () => void;
}

// Unique config per celebration type
const CELEB_CONFIG: Record<CelebType, { icon: string; headline: string; sub: string }> = {
  confetti: { icon: "🎊", headline: "Congratulations!", sub: "The stars aligned for you!" },
  fireworks: { icon: "🎆", headline: "Boom! We have a winner!", sub: "Lighting up the sky tonight!" },
  stars:  { icon: "⭐", headline: "A star is born!", sub: "You're shining bright!" },
  emoji:  { icon: "🥳", headline: "Party time!", sub: "Let the celebrations begin!" },
  coins:  { icon: "👑", headline: "Fortune favors you!", sub: "The crown is yours!" },
};

export default function WinnerReveal({
  winner, drawCount, celebType, prediction, streak, soundEnabled,
  onPickAgain, onRemoveAndDraw, onReset,
}: Props) {
  const [celebActive, setCelebActive] = useState(false);

  useEffect(() => {
    if (!winner) { setCelebActive(false); return; }
    setCelebActive(true);
    // Play the victory celebration jingle when the modal appears
    playWinnerCelebration(soundEnabled);
    const t = setTimeout(() => setCelebActive(false), 6000);
    return () => clearTimeout(t);
  }, [winner, soundEnabled]);

  const cfg = CELEB_CONFIG[celebType];
  const predictionCorrect = prediction !== null && winner !== null && prediction === winner.id;
  const predictionWrong = prediction !== null && winner !== null && prediction !== winner.id;

  return (
    <>
      {winner && <Celebration type={celebType} winner={winner} active={celebActive} />}

      <AnimatePresence>
        {winner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-60 flex items-center justify-center p-4"
            style={{ backdropFilter: "blur(18px) saturate(180%)", background: "rgba(245,243,255,0.72)" }}
            onClick={(e) => e.target === e.currentTarget && onPickAgain()}
          >
            <motion.div
              initial={{ scale: 0.65, y: 60, opacity: 0, rotateX: 12 }}
              animate={{ scale: 1, y: 0, opacity: 1, rotateX: 0 }}
              exit={{ scale: 0.88, y: -24, opacity: 0 }}
              transition={{ type: "spring", damping: 16, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-3xl overflow-hidden"
              style={{
                background: "white",
                boxShadow: `0 0 0 1.5px ${hexWithAlpha(winner.color, 0.18)}, 0 32px 80px rgba(0,0,0,0.14), 0 0 70px ${hexWithAlpha(winner.color, 0.22)}`,
                perspective: "800px",
              }}
            >
              {/* Animated color strip at top */}
              <motion.div
                className="h-1.5 w-full"
                animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
                transition={{ duration: 3, repeat: Infinity }}
                style={{
                  background: `linear-gradient(90deg, ${winner.color}, ${lightenColor(winner.color, 50)}, ${winner.color})`,
                  backgroundSize: "200% 100%",
                }}
              />

              {/* Ambient bg glow */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `radial-gradient(ellipse 85% 55% at 50% -5%, ${hexWithAlpha(winner.color, 0.09)} 0%, transparent 65%)`,
                }}
              />

              <div className="relative px-7 py-7 flex flex-col items-center gap-4">

                {/* ── RAG KORLA meme sticker — pops in 0.8s after modal ── */}
                <motion.div
                  initial={{ scale: 0, rotate: -18, opacity: 0 }}
                  animate={{ scale: 1, rotate: -6, opacity: 1 }}
                  transition={{ delay: 0.8, type: "spring", stiffness: 500, damping: 14 }}
                  className="absolute -top-2 -right-2 z-10 px-3 py-1.5 rounded-2xl shadow-lg cursor-default"
                  style={{
                    background: "linear-gradient(135deg, #FDE047, #FBBF24)",
                    border: "2.5px solid #D97706",
                    boxShadow: "0 4px 12px rgba(217,119,6,0.4)",
                  }}
                >
                  <motion.p
                    animate={{ scale: [1, 1.08, 1] }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                    className="text-xs font-black text-yellow-900 leading-none"
                  >
                    রাগ করলা? 😄
                  </motion.p>
                </motion.div>

                {/* Animated icon */}
                <motion.div
                  animate={{ y: [0, -12, 0], rotate: [-6, 6, -6], scale: [1, 1.05, 1] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
                  className="text-6xl leading-none mt-1"
                >
                  {cfg.icon}
                </motion.div>

                {/* Headline */}
                <div className="text-center">
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-0.5">
                    {drawCount > 1 ? `Draw #${drawCount}` : "Winner"}
                  </p>
                  <h2 className="text-2xl font-black text-gray-900">{cfg.headline}</h2>
                </div>

                {/* Winner card */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.82 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.22, type: "spring", stiffness: 320 }}
                  className="w-full rounded-2xl p-4 flex items-center gap-4"
                  style={{
                    background: `linear-gradient(135deg, ${hexWithAlpha(winner.color, 0.1)}, ${hexWithAlpha(winner.color, 0.04)})`,
                    border: `1.5px solid ${hexWithAlpha(winner.color, 0.22)}`,
                  }}
                >
                  <motion.div
                    animate={{
                      boxShadow: [
                        `0 0 0px  ${hexWithAlpha(winner.color, 0.3)}`,
                        `0 0 28px ${hexWithAlpha(winner.color, 0.65)}`,
                        `0 0 0px  ${hexWithAlpha(winner.color, 0.3)}`,
                      ],
                    }}
                    transition={{ duration: 1.8, repeat: Infinity }}
                    className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black text-white flex-shrink-0"
                    style={{ background: `linear-gradient(135deg, ${winner.color}, ${lightenColor(winner.color, 22)})` }}
                  >
                    {getInitials(winner.name)}
                  </motion.div>
                  <div>
                    <p className="text-xl font-black text-gray-900 leading-tight">{winner.name}</p>
                    <p className="text-sm font-medium mt-0.5" style={{ color: winner.color }}>
                      {cfg.sub}
                    </p>
                  </div>
                </motion.div>

                {/* Prediction result */}
                <AnimatePresence>
                  {(predictionCorrect || predictionWrong) && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9, height: 0 }}
                      animate={{ opacity: 1, scale: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="w-full rounded-xl px-4 py-3 flex items-center gap-3"
                      style={{
                        background: predictionCorrect ? "#F0FDF4" : "#FFF7ED",
                        border: predictionCorrect ? "1px solid #86EFAC" : "1px solid #FED7AA",
                      }}
                    >
                      <span className="text-2xl">{predictionCorrect ? "🎯" : "❌"}</span>
                      <div>
                        {predictionCorrect ? (
                          <>
                            <p className="text-sm font-bold text-green-700">Perfect prediction!</p>
                            {streak > 1 && (
                              <p className="text-xs text-green-600">🔥 {streak} correct in a row!</p>
                            )}
                          </>
                        ) : (
                          <p className="text-sm font-bold text-orange-700">Your prediction missed this one!</p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Buttons */}
                <div className="flex flex-col gap-2 w-full mt-1">
                  <button
                    onClick={onPickAgain}
                    className="w-full h-11 rounded-xl text-sm font-semibold text-gray-600 bg-gray-50 hover:bg-gray-100 border border-gray-200 flex items-center justify-center gap-2 transition-all active:scale-98"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Draw Again
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={onRemoveAndDraw}
                    className="w-full h-11 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2"
                    style={{
                      background: `linear-gradient(135deg, ${winner.color}, ${lightenColor(winner.color, 20)})`,
                      boxShadow: `0 4px 18px ${hexWithAlpha(winner.color, 0.38)}`,
                    }}
                  >
                    <UserMinus className="w-4 h-4" />
                    Remove &amp; Draw Again
                  </motion.button>
                  <button
                    onClick={onReset}
                    className="w-full h-9 rounded-xl text-xs font-medium text-gray-400 hover:text-gray-600 transition-all flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Reset Everything
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
