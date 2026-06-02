// Lightweight Web Audio sound effects for the brain games.
// All synthesized — no asset files needed.

function audio(): AudioContext | null {
  try { return new AudioContext(); } catch { return null; }
}

// Soft marimba-like pluck when picking a digit / tapping
export function playTap(enabled: boolean, freq = 660) {
  if (!enabled) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = "triangle";
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.22, ac.currentTime + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.18);
  osc.connect(g); g.connect(ac.destination);
  osc.start(); osc.stop(ac.currentTime + 0.2);
}

// Low "undo" tone when removing a digit
export function playBack(enabled: boolean) {
  if (!enabled) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(380, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(220, ac.currentTime + 0.12);
  g.gain.setValueAtTime(0.18, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.14);
  osc.connect(g); g.connect(ac.destination);
  osc.start(); osc.stop(ac.currentTime + 0.16);
}

// Submit a guess — brightness scales with how many are exactly right (pakka)
export function playSubmit(enabled: boolean, pakka: number) {
  if (!enabled) return;
  const ac = audio();
  if (!ac) return;
  // base notes; more pakka → higher, brighter arpeggio
  const scale = [392, 440, 523.25, 587.33, 659.25]; // G A C D E
  const start = Math.min(pakka, 2);
  const notes = [scale[start], scale[start + 1] ?? 659.25, scale[start + 2] ?? 784];
  notes.forEach((f, i) => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "triangle";
    osc.frequency.value = f;
    const t = ac.currentTime + i * 0.07;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(g); g.connect(ac.destination);
    osc.start(t); osc.stop(t + 0.22);
  });
}

// Triumphant win fanfare
export function playGameWin(enabled: boolean) {
  if (!enabled) return;
  const ac = audio();
  if (!ac) return;
  const notes: [number, number][] = [
    [523.25, 0.0], [659.25, 0.1], [783.99, 0.2], [1046.5, 0.32],
  ];
  notes.forEach(([f, dt]) => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "triangle";
    osc.frequency.value = f;
    const t = ac.currentTime + dt;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.26, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    osc.connect(g); g.connect(ac.destination);
    osc.start(t); osc.stop(t + 0.5);
  });
}

// Gentle "aww" descending tone on loss
export function playGameLose(enabled: boolean) {
  if (!enabled) return;
  const ac = audio();
  if (!ac) return;
  const notes = [440, 392, 329.63, 261.63];
  notes.forEach((f, i) => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "sine";
    osc.frequency.value = f;
    const t = ac.currentTime + i * 0.14;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(g); g.connect(ac.destination);
    osc.start(t); osc.stop(t + 0.34);
  });
}
