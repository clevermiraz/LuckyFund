"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Upload, Download, X, Users2 } from "lucide-react";
import { Participant } from "@/lib/types";
import { generateId, getRandomColor, getInitials, hexWithAlpha } from "@/lib/utils";

interface Props {
  participants: Participant[];
  onChange: (p: Participant[]) => void;
  disabled?: boolean;
}

export default function ParticipantPanel({ participants, onChange, disabled }: Props) {
  const [input, setInput] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const addNames = (text: string) => {
    const names = text.split(/[\n,]+/).map((n) => n.trim()).filter(Boolean);
    if (!names.length) return;
    onChange([...participants, ...names.map((name) => ({ id: generateId(), name, color: getRandomColor() }))]);
    setInput("");
  };

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") { e.preventDefault(); addNames(input); }
  };

  const remove = (id: string) => onChange(participants.filter((p) => p.id !== id));
  const clearAll = () => onChange([]);

  const exportList = () => {
    const blob = new Blob([participants.map((p) => p.name).join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "participants.txt"; a.click();
    URL.revokeObjectURL(url);
  };

  const importList = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => addNames(ev.target?.result as string);
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-md shadow-violet-200">
            <Users2 className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-gray-800">Participants</h2>
            <p className="text-xs text-gray-400">
              {participants.length} {participants.length === 1 ? "person" : "people"} entered
            </p>
          </div>
        </div>
        <div className="flex gap-0.5">
          <button
            onClick={() => fileRef.current?.click()}
            disabled={disabled}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-violet-600 hover:bg-violet-50 transition-all disabled:opacity-40"
            title="Import .txt"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={exportList}
            disabled={!participants.length || disabled}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-violet-600 hover:bg-violet-50 transition-all disabled:opacity-40"
            title="Export list"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          {participants.length > 0 && (
            <button
              onClick={clearAll}
              disabled={disabled}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all disabled:opacity-40"
              title="Clear all"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          disabled={disabled}
          placeholder="Add a name…"
          className="flex-1 h-10 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-700 placeholder:text-gray-300 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 transition-all disabled:opacity-50"
        />
        <button
          onClick={() => addNames(input)}
          disabled={!input.trim() || disabled}
          className="w-10 h-10 rounded-xl bg-violet-600 hover:bg-violet-500 flex items-center justify-center text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-sm shadow-violet-200"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Paste hint */}
      <p className="text-xs text-gray-350 text-gray-400 -mt-2">
        Paste multiple names separated by commas or new lines
      </p>

      {/* List */}
      <div className="flex-1 overflow-y-auto min-h-0 space-y-1.5 pr-0.5">
        <AnimatePresence initial={false}>
          {participants.map((p, i) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, x: -16, height: 0 }}
              animate={{ opacity: 1, x: 0, height: "auto" }}
              exit={{ opacity: 0, x: 16, height: 0 }}
              transition={{ duration: 0.18, delay: i < 6 ? i * 0.025 : 0 }}
              className="group flex items-center gap-2.5 px-3 py-2 rounded-xl border transition-all cursor-default"
              style={{
                background: hexWithAlpha(p.color, 0.04),
                borderColor: hexWithAlpha(p.color, 0.15),
              }}
              whileHover={{
                background: hexWithAlpha(p.color, 0.08),
                borderColor: hexWithAlpha(p.color, 0.25),
              }}
            >
              {/* Avatar */}
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                style={{
                  background: hexWithAlpha(p.color, 0.15),
                  border: `1.5px solid ${hexWithAlpha(p.color, 0.3)}`,
                  color: p.color,
                }}
              >
                {getInitials(p.name)}
              </div>

              {/* Name */}
              <span className="flex-1 text-sm font-medium text-gray-700 truncate">{p.name}</span>

              {/* Number */}
              <span className="text-xs text-gray-300 group-hover:opacity-0 transition-opacity flex-shrink-0">
                #{i + 1}
              </span>

              {/* Remove */}
              {!disabled && (
                <button
                  onClick={() => remove(p.id)}
                  className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-all flex-shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {participants.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-gray-300">
            <Users2 className="w-10 h-10 mb-3 opacity-40" />
            <p className="text-sm font-medium">No participants yet</p>
            <p className="text-xs mt-1 text-gray-350">Add names above to get started</p>
          </div>
        )}
      </div>

      <input ref={fileRef} type="file" accept=".txt,.csv" className="hidden" onChange={importList} />
    </div>
  );
}
