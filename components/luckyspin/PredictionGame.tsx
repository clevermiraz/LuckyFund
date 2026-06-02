"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flame } from "lucide-react";
import { Participant } from "@/lib/types";
import { getInitials, hexWithAlpha, lightenColor } from "@/lib/utils";

interface Props {
  participants: Participant[];
  prediction: string | null;           // participant id
  onPredict: (id: string | null) => void;
  result: "correct" | "wrong" | null;  // set after draw
  streak: number;
  correctName: string | null;          // winner name (to show in wrong result)
  disabled: boolean;
}

export default function PredictionGame({
  participants, prediction, onPredict, result, streak, correctName, disabled,
}: Props) {
  const [justChanged, setJustChanged] = useState(false);

  const handlePick = (id: string) => {
    if (disabled || result !== null) return;
    onPredict(prediction === id ? null : id); // toggle off if same
    setJustChanged(true);
    setTimeout(() => setJustChanged(false), 600);
  };

  const predicted = participants.find((p) => p.id === prediction);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className="rounded-2xl overflow-hidden"
      style={{
        background: "white",
        boxShadow: "0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.05)",
        border: result === "correct"
          ? "1.5px solid #22c55e"
          : result === "wrong"
          ? "1.5px solid #f97316"
          : "1px solid rgba(0,0,0,0.06)",
      }}
    >
      {/* Header */}
      <div className="px-4 py-3 flex items-center justify-between border-b border-gray-50">
        <div className="flex items-center gap-2">
          <span className="text-base">🔮</span>
          <div>
            <p className="text-sm font-bold text-gray-800">Predict the Winner</p>
            <p className="text-xs text-gray-400">
              {result !== null
                ? result === "correct" ? "🎯 Perfect call!" : "❌ Not this time"
                : prediction
                ? `Locked in: ${predicted?.name}`
                : "Tap a name before drawing"}
            </p>
          </div>
        </div>

        {/* Streak */}
        <AnimatePresence>
          {streak > 0 && (
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold"
              style={{ background: "#FFF7ED", color: "#EA580C", border: "1px solid #FED7AA" }}
            >
              <Flame className="w-3 h-3" />
              {streak} {streak === 1 ? "in a row" : "streak"}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Result banner */}
      <AnimatePresence>
        {result !== null && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div
              className="px-4 py-2.5 flex items-center gap-2.5"
              style={{
                background: result === "correct" ? "#F0FDF4" : "#FFF7ED",
                borderBottom: result === "correct" ? "1px solid #BBF7D0" : "1px solid #FED7AA",
              }}
            >
              <span className="text-xl">{result === "correct" ? "🎯" : "❌"}</span>
              <div>
                {result === "correct" ? (
                  <>
                    <p className="text-sm font-bold text-green-700">You nailed it!</p>
                    {streak > 1 && (
                      <p className="text-xs text-green-600">
                        🔥 {streak} correct in a row — you&apos;re on fire!
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-sm font-bold text-orange-700">
                      You picked {predicted?.name || "—"}{correctName ? `, ${correctName} won` : ""}
                    </p>
                    <p className="text-xs text-orange-600">Better luck next round!</p>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Participant grid */}
      <div className="p-3 grid grid-cols-4 gap-1.5">
        {participants.map((p) => {
          const isPicked = prediction === p.id;
          const isWinner = result !== null && p.id === prediction && result === "correct";
          const isLoser = result === "wrong" && prediction === p.id;

          return (
            <motion.button
              key={p.id}
              onClick={() => handlePick(p.id)}
              disabled={disabled || result !== null}
              whileHover={!disabled && result === null ? { scale: 1.06, y: -2 } : {}}
              whileTap={!disabled && result === null ? { scale: 0.95 } : {}}
              animate={
                isPicked && justChanged
                  ? { scale: [1, 1.12, 1] }
                  : isWinner
                  ? { scale: [1, 1.08, 1] }
                  : {}
              }
              transition={{ duration: 0.35 }}
              className="relative rounded-xl p-2 flex flex-col items-center gap-1 transition-all"
              style={{
                background: isPicked
                  ? hexWithAlpha(p.color, 0.15)
                  : "rgba(0,0,0,0.02)",
                border: isPicked
                  ? `1.5px solid ${hexWithAlpha(p.color, 0.4)}`
                  : "1.5px solid transparent",
                opacity: disabled && !isPicked ? 0.5 : 1,
                cursor: disabled || result !== null ? "default" : "pointer",
              }}
            >
              {/* Avatar */}
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                style={{
                  background: `linear-gradient(135deg, ${p.color}, ${lightenColor(p.color, 20)})`,
                  boxShadow: isPicked ? `0 2px 8px ${hexWithAlpha(p.color, 0.4)}` : "none",
                }}
              >
                {getInitials(p.name)}
              </div>

              {/* Name */}
              <span
                className="text-xs font-medium text-center leading-tight line-clamp-1 w-full"
                style={{ color: isPicked ? p.color : "#6B7280" }}
              >
                {p.name.split(" ")[0]}
              </span>

              {/* Checkmark or X */}
              {isWinner && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-green-500 flex items-center justify-center text-white text-xs font-bold shadow"
                >
                  ✓
                </motion.div>
              )}
              {isLoser && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-orange-500 flex items-center justify-center text-white text-xs font-bold shadow"
                >
                  ✗
                </motion.div>
              )}
              {isPicked && !isWinner && !isLoser && (
                <div
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-white text-xs shadow"
                  style={{ background: p.color }}
                >
                  ✓
                </div>
              )}
            </motion.button>
          );
        })}
      </div>

      {participants.length === 0 && (
        <div className="px-4 pb-4 text-center text-gray-300 text-xs">
          Add participants to make a prediction
        </div>
      )}
    </motion.div>
  );
}
