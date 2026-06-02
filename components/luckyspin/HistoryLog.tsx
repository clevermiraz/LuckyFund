"use client";

import { motion, AnimatePresence } from "framer-motion";
import { History, X, Trophy } from "lucide-react";
import { DrawRecord } from "@/lib/types";
import { getInitials, hexWithAlpha, lightenColor } from "@/lib/utils";

interface Props {
  history: DrawRecord[];
  onClear: () => void;
}

function formatTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];

export default function HistoryLog({ history, onClear }: Props) {
  return (
    <div className="flex flex-col gap-3" style={{ height: "100%" }}>
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <History className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Draw History</span>
          {history.length > 0 && (
            <span className="text-xs font-bold text-violet-600 bg-violet-50 border border-violet-100 rounded-full px-2 py-0.5">
              {history.length} draws
            </span>
          )}
        </div>
        {history.length > 0 && (
          <button
            onClick={onClear}
            className="flex items-center gap-1 text-xs text-gray-300 hover:text-red-400 transition-colors"
          >
            <X className="w-3 h-3" /> Clear
          </button>
        )}
      </div>

      {/* Scrollable list — takes remaining height */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
        <AnimatePresence initial={false}>
          {history.map((rec, i) => {
            const drawNum = history.length - i; // newest = highest number
            const ordinal = ORDINALS[drawNum - 1] ?? `#${drawNum}`;
            return (
              <motion.div
                key={rec.id}
                initial={{ opacity: 0, y: -10, height: 0, marginBottom: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto", marginBottom: 6 }}
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="overflow-hidden"
              >
                <div
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl transition-colors"
                  style={{
                    background: hexWithAlpha(rec.winner.color, 0.04),
                    border: `1px solid ${hexWithAlpha(rec.winner.color, 0.12)}`,
                  }}
                >
                  {/* Draw position badge */}
                  <div
                    className="flex-shrink-0 w-9 h-9 rounded-lg flex flex-col items-center justify-center text-white"
                    style={{
                      background: `linear-gradient(135deg, ${rec.winner.color}, ${lightenColor(rec.winner.color, 25)})`,
                      boxShadow: `0 2px 8px ${hexWithAlpha(rec.winner.color, 0.35)}`,
                    }}
                  >
                    <Trophy className="w-3 h-3 opacity-80" />
                    <span className="text-[9px] font-bold leading-none mt-0.5">{ordinal}</span>
                  </div>

                  {/* Winner info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-800 truncate leading-tight">
                      {rec.winner.name}
                    </p>
                    <p className="text-xs text-gray-400 leading-tight mt-0.5">
                      {formatTime(rec.timestamp)}
                    </p>
                  </div>

                  {/* Avatar */}
                  <div
                    className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
                    style={{
                      background: hexWithAlpha(rec.winner.color, 0.12),
                      color: rec.winner.color,
                      border: `1px solid ${hexWithAlpha(rec.winner.color, 0.25)}`,
                    }}
                  >
                    {getInitials(rec.winner.name)}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {history.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-gray-300 py-4">
            <History className="w-8 h-8 mb-2 opacity-40" />
            <p className="text-xs font-medium">No draws yet</p>
            <p className="text-xs opacity-70 mt-0.5">Winners will appear here</p>
          </div>
        )}
      </div>
    </div>
  );
}
