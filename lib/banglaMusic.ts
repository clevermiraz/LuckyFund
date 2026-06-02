// Bangla folk melody synthesizer — D major pentatonic (Bhupali raga / Baul style)
// D4  E4     F#4    A4     B4     D5     E5     F#5    A5
// 293 329.63 369.99 440.00 493.88 587.33 659.25 739.99 880.00

type NoteSpec = [freq: number, start: number, dur: number, vol?: number];

function ctx(): AudioContext | null {
  try { return new AudioContext(); } catch { return null; }
}

function schedMelody(
  audioCtx: AudioContext,
  dest: AudioNode,
  freq: number,
  t: number,
  dur: number,
  vol = 0.22,
) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const now = audioCtx.currentTime;

  osc.type = "triangle";
  osc.frequency.value = freq;

  // Subtle vibrato — gives it that harmonium warmth
  const lfo = audioCtx.createOscillator();
  const lfoG = audioCtx.createGain();
  lfo.type = "sine";
  lfo.frequency.value = 5.2;
  lfoG.gain.value = freq * 0.006;
  lfo.connect(lfoG);
  lfoG.connect(osc.frequency);
  lfo.start(now + t);
  lfo.stop(now + t + dur + 0.08);

  gain.gain.setValueAtTime(0, now + t);
  gain.gain.linearRampToValueAtTime(vol, now + t + 0.022);
  gain.gain.setValueAtTime(vol * 0.82, now + t + dur * 0.55);
  gain.gain.exponentialRampToValueAtTime(0.001, now + t + dur + 0.06);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(now + t);
  osc.stop(now + t + dur + 0.1);
}

function schedDrone(audioCtx: AudioContext, dest: AudioNode, freq: number, dur: number) {
  // Ektara-style drone — sine wave sustain
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const now = audioCtx.currentTime;
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(now);
  osc.stop(now + dur + 0.1);
}

function schedTabla(audioCtx: AudioContext, dest: AudioNode, t: number, pitch = 80, vol = 0.13) {
  const now = audioCtx.currentTime;
  // Percussive noise burst (dayan)
  const len1 = Math.floor(audioCtx.sampleRate * 0.055);
  const noise = audioCtx.createBuffer(1, len1, audioCtx.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < len1; i++) {
    nd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.011));
  }
  // Low bayan (bass drum hit)
  const len2 = Math.floor(audioCtx.sampleRate * 0.09);
  const bayan = audioCtx.createBuffer(1, len2, audioCtx.sampleRate);
  const bd = bayan.getChannelData(0);
  for (let i = 0; i < len2; i++) {
    bd[i] =
      Math.sin((2 * Math.PI * pitch * i) / audioCtx.sampleRate) *
      Math.exp(-i / (audioCtx.sampleRate * 0.038));
  }

  const s1 = audioCtx.createBufferSource();
  const s2 = audioCtx.createBufferSource();
  const g = audioCtx.createGain();
  g.gain.value = vol;
  s1.buffer = noise;
  s2.buffer = bayan;
  s1.connect(g);
  s2.connect(g);
  g.connect(dest);
  s1.start(now + t);
  s2.start(now + t);
}

function addReverb(audioCtx: AudioContext): ConvolverNode {
  const convolver = audioCtx.createConvolver();
  const len = audioCtx.sampleRate * 1.2;
  const buf = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
    }
  }
  convolver.buffer = buf;
  return convolver;
}

// ── Draw melody (Baul-inspired, ~3.3s) ──────────────────────────────────────

export function playBanglaDrawMusic(enabled: boolean) {
  if (!enabled) return;
  const audioCtx = ctx();
  if (!audioCtx) return;

  const master = audioCtx.createGain();
  master.gain.value = 0.78;

  // Light reverb chain
  const reverb = addReverb(audioCtx);
  const dryGain = audioCtx.createGain();
  const wetGain = audioCtx.createGain();
  dryGain.gain.value = 0.75;
  wetGain.gain.value = 0.25;
  master.connect(dryGain);
  master.connect(reverb);
  reverb.connect(wetGain);
  dryGain.connect(audioCtx.destination);
  wetGain.connect(audioCtx.destination);

  // D2 drone (ektara feel)
  schedDrone(audioCtx, master, 73.42, 3.5);
  // A2 fifth
  schedDrone(audioCtx, master, 110.00, 3.5);

  // Melody — D major pentatonic ascending / descending phrases
  const melody: NoteSpec[] = [
    // ── Phrase 1: ascending run ──
    [293.66, 0.00, 0.13],       // D4
    [329.63, 0.13, 0.11],       // E4
    [369.99, 0.24, 0.13],       // F#4
    [440.00, 0.37, 0.19, 0.24], // A4 (accent)
    [493.88, 0.56, 0.16, 0.26], // B4 (peak)
    // ── Phrase 2: graceful descent ──
    [440.00, 0.74, 0.11],       // A4
    [369.99, 0.85, 0.12],       // F#4
    [329.63, 0.97, 0.12],       // E4
    [293.66, 1.09, 0.22],       // D4 (rest)
    // ── Phrase 3: higher range ──
    [369.99, 1.34, 0.11],       // F#4
    [440.00, 1.45, 0.11],       // A4
    [493.88, 1.56, 0.14],       // B4
    [587.33, 1.70, 0.22, 0.26], // D5 (high peak)
    [493.88, 1.94, 0.10],       // B4
    [440.00, 2.04, 0.12],       // A4
    [369.99, 2.16, 0.11],       // F#4
    [329.63, 2.27, 0.12],       // E4
    [293.66, 2.39, 0.22],       // D4
    // ── Final flourish ──
    [329.63, 2.64, 0.09],       // E4
    [369.99, 2.73, 0.09],       // F#4
    [440.00, 2.82, 0.11],       // A4
    [493.88, 2.93, 0.12],       // B4
    [587.33, 3.05, 0.38, 0.28], // D5 (held final)
  ];

  melody.forEach(([f, t, d, v]) => schedMelody(audioCtx, master, f, t, d, v));

  // Tabla rhythm — dadra taal feel (6-beat cycle ~0.77s)
  const tablaPattern = [0.00, 0.19, 0.38, 0.57, 0.77, 0.96,
                        1.15, 1.34, 1.54, 1.73, 1.92, 2.12,
                        2.31, 2.50, 2.69, 2.88, 3.07];
  tablaPattern.forEach((t, i) => {
    // Accent on beats 1 and 4 of 6
    const isAccent = i % 6 === 0 || i % 6 === 3;
    schedTabla(audioCtx, master, t, isAccent ? 75 : 90, isAccent ? 0.16 : 0.10);
  });
}

// ── Winner jingle (triumphant, ~2.5s) ────────────────────────────────────────

export function playWinnerJingle(enabled: boolean) {
  if (!enabled) return;
  const audioCtx = ctx();
  if (!audioCtx) return;

  const master = audioCtx.createGain();
  master.gain.value = 0.82;

  const reverb = addReverb(audioCtx);
  const dryG = audioCtx.createGain();
  const wetG = audioCtx.createGain();
  dryG.gain.value = 0.65;
  wetG.gain.value = 0.35;
  master.connect(dryG);
  master.connect(reverb);
  reverb.connect(wetG);
  dryG.connect(audioCtx.destination);
  wetG.connect(audioCtx.destination);

  // Rising fanfare + celebratory melody
  const jingle: NoteSpec[] = [
    // ── Triumphant arpeggio up ──
    [293.66, 0.00, 0.13, 0.28], // D4
    [369.99, 0.13, 0.11, 0.28], // F#4
    [440.00, 0.24, 0.13, 0.28], // A4
    [587.33, 0.37, 0.16, 0.30], // D5
    // ── Celebratory phrase ──
    [659.25, 0.55, 0.13, 0.32], // E5
    [739.99, 0.68, 0.15, 0.34], // F#5
    [880.00, 0.83, 0.30, 0.36], // A5 ← big high note!
    // ── Resolution down ──
    [739.99, 1.15, 0.10, 0.28], // F#5
    [659.25, 1.25, 0.11, 0.26], // E5
    [587.33, 1.36, 0.12, 0.26], // D5
    [493.88, 1.48, 0.10, 0.24], // B4
    [440.00, 1.58, 0.11, 0.24], // A4
    // ── Grand held finale ──
    [587.33, 1.72, 0.65, 0.30], // D5 (held)
  ];

  jingle.forEach(([f, t, d, v]) => schedMelody(audioCtx, master, f, t, d, v));

  // Harmony layer (perfect fifth below)
  const harmony: NoteSpec[] = [
    [220.00, 0.37, 0.16, 0.14],  // A3
    [440.00, 0.55, 0.45, 0.16],  // A4
    [369.99, 1.72, 0.65, 0.14],  // F#4
  ];
  harmony.forEach(([f, t, d, v]) => schedMelody(audioCtx, master, f, t, d, v));

  // Bell-like overtones on the finale note
  [1174.66, 1760].forEach((freq) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    const now = audioCtx.currentTime;
    osc.type = "sine";
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.08, now + 0.83);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
    osc.connect(g);
    g.connect(master);
    osc.start(now + 0.83);
    osc.stop(now + 2.3);
  });

  // 3 celebratory tabla accents
  [0.00, 0.55, 0.83].forEach((t) => schedTabla(audioCtx, master, t, 70, 0.18));
}

// ── Track 2: Rabindra Sangeet style (G major: G A B D E) ─────────────────────
// Lyrical, flowing — like the Tagore tradition

export function playBanglaDrawMusic2(enabled: boolean) {
  if (!enabled) return;
  const audioCtx = ctx();
  if (!audioCtx) return;
  const master = audioCtx.createGain();
  master.gain.value = 0.78;
  const reverb = addReverb(audioCtx);
  const dry = audioCtx.createGain(); dry.gain.value = 0.72;
  const wet = audioCtx.createGain(); wet.gain.value = 0.28;
  master.connect(dry); master.connect(reverb); reverb.connect(wet);
  dry.connect(audioCtx.destination); wet.connect(audioCtx.destination);

  schedDrone(audioCtx, master, 98.00, 3.4);   // G2 drone
  schedDrone(audioCtx, master, 146.83, 3.4);  // D3 fifth

  // G major pentatonic: G4=392 A4=440 B4=493.88 D5=587.33 E5=659.25 G5=784
  const melody: NoteSpec[] = [
    [392.00, 0.00, 0.18, 0.22], // G4
    [440.00, 0.18, 0.15],       // A4
    [493.88, 0.33, 0.16],       // B4
    [587.33, 0.49, 0.22, 0.26], // D5
    [659.25, 0.71, 0.24, 0.28], // E5  ← peak
    [587.33, 0.95, 0.16],       // D5
    [493.88, 1.11, 0.14],       // B4
    [440.00, 1.25, 0.14],       // A4
    [392.00, 1.39, 0.25],       // G4

    [440.00, 1.67, 0.13],       // A4
    [493.88, 1.80, 0.13],       // B4
    [587.33, 1.93, 0.16],       // D5
    [659.25, 2.09, 0.16],       // E5
    [784.00, 2.25, 0.28, 0.30], // G5 ← high point
    [659.25, 2.53, 0.12],       // E5
    [587.33, 2.65, 0.12],       // D5
    [493.88, 2.77, 0.12],       // B4
    [440.00, 2.89, 0.12],       // A4
    [392.00, 3.01, 0.38, 0.26], // G4 final
  ];
  melody.forEach(([f, t, d, v]) => schedMelody(audioCtx, master, f, t, d, v));

  const tab = [0.00, 0.25, 0.49, 0.73, 0.95, 1.20, 1.45, 1.67, 1.90, 2.14, 2.37, 2.60, 2.84, 3.04];
  tab.forEach((t, i) => schedTabla(audioCtx, master, t, 85, i % 3 === 0 ? 0.15 : 0.09));
}

// ── Track 3: Bhatiali (river song) — A minor pentatonic ──────────────────────
// A4=440 C5=523.25 D5=587.33 E5=659.25 G5=784

export function playBanglaDrawMusic3(enabled: boolean) {
  if (!enabled) return;
  const audioCtx = ctx();
  if (!audioCtx) return;
  const master = audioCtx.createGain();
  master.gain.value = 0.80;
  const reverb = addReverb(audioCtx);
  const dry = audioCtx.createGain(); dry.gain.value = 0.60;
  const wet = audioCtx.createGain(); wet.gain.value = 0.40;
  master.connect(dry); master.connect(reverb); reverb.connect(wet);
  dry.connect(audioCtx.destination); wet.connect(audioCtx.destination);

  schedDrone(audioCtx, master, 110.00, 3.6);   // A2
  schedDrone(audioCtx, master, 164.81, 3.6);   // E3

  const melody: NoteSpec[] = [
    [440.00, 0.00, 0.16],       // A4
    [523.25, 0.16, 0.14],       // C5
    [587.33, 0.30, 0.17],       // D5
    [659.25, 0.47, 0.24, 0.28], // E5 peak
    [784.00, 0.71, 0.20, 0.30], // G5 high
    [659.25, 0.91, 0.13],       // E5
    [587.33, 1.04, 0.14],       // D5
    [523.25, 1.18, 0.13],       // C5
    [440.00, 1.31, 0.28],       // A4

    [523.25, 1.62, 0.12],       // C5
    [587.33, 1.74, 0.14],       // D5
    [659.25, 1.88, 0.18],       // E5
    [784.00, 2.06, 0.22, 0.30], // G5
    [659.25, 2.28, 0.12],       // E5
    [587.33, 2.40, 0.12],       // D5
    [523.25, 2.52, 0.14],       // C5
    [440.00, 2.66, 0.50, 0.28], // A4 long held
  ];
  melody.forEach(([f, t, d, v]) => schedMelody(audioCtx, master, f, t, d, v));

  // Slower, flowing tabla (like a boat rocking)
  [0.00, 0.47, 0.91, 1.31, 1.74, 2.18, 2.62].forEach((t, i) =>
    schedTabla(audioCtx, master, t, 78, i % 2 === 0 ? 0.14 : 0.08));
}

// ── Track 4: Bihu / Festival (fast, E major pentatonic) ──────────────────────
// E4=329.63 F#4=369.99 A4=440 B4=493.88 C#5=554.37 E5=659.25

export function playBanglaDrawMusic4(enabled: boolean) {
  if (!enabled) return;
  const audioCtx = ctx();
  if (!audioCtx) return;
  const master = audioCtx.createGain();
  master.gain.value = 0.76;
  const reverb = addReverb(audioCtx);
  const dry = audioCtx.createGain(); dry.gain.value = 0.78;
  const wet = audioCtx.createGain(); wet.gain.value = 0.22;
  master.connect(dry); master.connect(reverb); reverb.connect(wet);
  dry.connect(audioCtx.destination); wet.connect(audioCtx.destination);

  schedDrone(audioCtx, master, 82.41, 3.2);   // E2

  const melody: NoteSpec[] = [
    // Fast triplet feel
    [329.63, 0.00, 0.10], [369.99, 0.10, 0.09], [440.00, 0.19, 0.10],
    [493.88, 0.29, 0.10], [554.37, 0.39, 0.10], [659.25, 0.49, 0.16, 0.26],
    [554.37, 0.65, 0.09], [493.88, 0.74, 0.09], [440.00, 0.83, 0.09],
    [369.99, 0.92, 0.09], [329.63, 1.01, 0.18],

    [440.00, 1.22, 0.09], [493.88, 1.31, 0.09], [554.37, 1.40, 0.09],
    [659.25, 1.49, 0.12], [493.88, 1.61, 0.09], [440.00, 1.70, 0.09],
    [369.99, 1.79, 0.09], [329.63, 1.88, 0.16],

    [369.99, 2.07, 0.09], [440.00, 2.16, 0.09], [493.88, 2.25, 0.10],
    [554.37, 2.35, 0.10], [659.25, 2.45, 0.15, 0.28],
    [493.88, 2.60, 0.09], [440.00, 2.69, 0.09], [369.99, 2.78, 0.09],
    [329.63, 2.87, 0.38, 0.26],
  ];
  melody.forEach(([f, t, d, v]) => schedMelody(audioCtx, master, f, t, d, v));

  // Fast festival tabla
  const beat = 0.19;
  for (let i = 0; i < 17; i++) {
    schedTabla(audioCtx, master, i * beat, i % 4 === 0 ? 70 : 88, i % 4 === 0 ? 0.17 : 0.10);
  }
}

// ── Track 5: Happy C major jingle ─────────────────────────────────────────────
// Cheerful, bouncy, universally catchy — C4 D4 E4 G4 A4 C5

export function playBanglaDrawMusic5(enabled: boolean) {
  if (!enabled) return;
  const audioCtx = ctx();
  if (!audioCtx) return;
  const master = audioCtx.createGain();
  master.gain.value = 0.75;
  const reverb = addReverb(audioCtx);
  const dry = audioCtx.createGain(); dry.gain.value = 0.80;
  const wet = audioCtx.createGain(); wet.gain.value = 0.20;
  master.connect(dry); master.connect(reverb); reverb.connect(wet);
  dry.connect(audioCtx.destination); wet.connect(audioCtx.destination);

  schedDrone(audioCtx, master, 65.41, 3.5);   // C2

  const melody: NoteSpec[] = [
    [261.63, 0.00, 0.15, 0.24], // C4
    [329.63, 0.15, 0.13],       // E4
    [392.00, 0.28, 0.13],       // G4
    [440.00, 0.41, 0.18, 0.26], // A4
    [523.25, 0.59, 0.22, 0.28], // C5 ← peak
    [440.00, 0.81, 0.12],       // A4
    [392.00, 0.93, 0.12],       // G4
    [329.63, 1.05, 0.12],       // E4
    [261.63, 1.17, 0.22],       // C4

    [329.63, 1.42, 0.11],       // E4
    [392.00, 1.53, 0.11],       // G4
    [440.00, 1.64, 0.14],       // A4
    [523.25, 1.78, 0.16, 0.28], // C5
    [587.33, 1.94, 0.18, 0.30], // D5 ← surprise high
    [523.25, 2.12, 0.12],       // C5
    [440.00, 2.24, 0.11],       // A4
    [392.00, 2.35, 0.11],       // G4
    [329.63, 2.46, 0.11],       // E4
    [261.63, 2.57, 0.42, 0.26], // C4 final
  ];
  melody.forEach(([f, t, d, v]) => schedMelody(audioCtx, master, f, t, d, v));

  // Bouncy, upbeat tabla
  const pts = [0.00, 0.19, 0.36, 0.52, 0.67, 0.83, 0.98, 1.14,
               1.29, 1.45, 1.61, 1.76, 1.92, 2.07, 2.24, 2.39, 2.55, 2.70];
  pts.forEach((t, i) => schedTabla(audioCtx, master, t, 90, i % 4 === 0 ? 0.16 : 0.09));
}

// ── Router: pick a track by index (0-4) ──────────────────────────────────────

const DRAW_TRACKS = [
  playBanglaDrawMusic,
  playBanglaDrawMusic2,
  playBanglaDrawMusic3,
  playBanglaDrawMusic4,
  playBanglaDrawMusic5,
];

export function playDrawMusicVariant(trackIndex: number, enabled: boolean) {
  DRAW_TRACKS[trackIndex % DRAW_TRACKS.length](enabled);
}

export const TOTAL_MUSIC_TRACKS = DRAW_TRACKS.length;

// ── Winner celebration jingle: punchy 3-beat + fanfare (~2.8s) ───────────────
// A fun, original synthesized victory sound for winner reveal

export function playWinnerCelebration(enabled: boolean) {
  if (!enabled) return;
  const audioCtx = ctx();
  if (!audioCtx) return;

  // Resume AudioContext in case browser suspended it (autoplay policy)
  const go = () => {
    const master = audioCtx.createGain();
    master.gain.value = 1.0;                       // full volume
    const reverb = addReverb(audioCtx);
    const dry = audioCtx.createGain(); dry.gain.value = 0.70;
    const wet = audioCtx.createGain(); wet.gain.value = 0.30;
    master.connect(dry); master.connect(reverb); reverb.connect(wet);
    dry.connect(audioCtx.destination); wet.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    // ── 3 punchy beats: "Rag – kor – LA!" ──
    // Beat 1 "Rag" — short staccato hit
    const b1 = audioCtx.createOscillator();
    const g1 = audioCtx.createGain();
    b1.type = "sawtooth"; b1.frequency.value = 523.25; // C5
    g1.gain.setValueAtTime(0.55, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
    b1.connect(g1); g1.connect(master); b1.start(now); b1.stop(now + 0.12);

    // Beat 2 "kor" — slightly higher, staccato
    const b2 = audioCtx.createOscillator();
    const g2 = audioCtx.createGain();
    b2.type = "sawtooth"; b2.frequency.value = 659.25; // E5
    g2.gain.setValueAtTime(0.55, now + 0.14);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    b2.connect(g2); g2.connect(master); b2.start(now + 0.14); b2.stop(now + 0.30);

    // Beat 3 "LA!" — BIG emphasized note that bends DOWN (the funny comic slide)
    const b3 = audioCtx.createOscillator();
    const g3 = audioCtx.createGain();
    b3.type = "sawtooth";
    b3.frequency.setValueAtTime(987.77, now + 0.33);                       // B5 — starts high
    b3.frequency.exponentialRampToValueAtTime(523.25, now + 0.33 + 0.60); // slides to C5
    g3.gain.setValueAtTime(0.60, now + 0.33);
    g3.gain.setValueAtTime(0.55, now + 0.65);
    g3.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
    b3.connect(g3); g3.connect(master); b3.start(now + 0.33); b3.stop(now + 1.02);

    // Harmonic fifth below beat 3 (makes the punch feel full)
    const harm = audioCtx.createOscillator();
    const hg = audioCtx.createGain();
    harm.type = "sine";
    harm.frequency.setValueAtTime(493.88, now + 0.33);
    harm.frequency.exponentialRampToValueAtTime(261.63, now + 0.33 + 0.60);
    hg.gain.setValueAtTime(0.22, now + 0.33);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    harm.connect(hg); hg.connect(master); harm.start(now + 0.33); harm.stop(now + 1.0);

    // ── celebratory ascending fanfare after the "LA!" punch ──
    const fanfare: NoteSpec[] = [
      [523.25, 1.06, 0.10, 0.36], // C5
      [659.25, 1.18, 0.10, 0.36], // E5
      [783.99, 1.30, 0.10, 0.36], // G5
      [1046.5, 1.42, 0.38, 0.40], // C6 ← triumphant peak
      [880.00, 1.84, 0.11, 0.28],
      [783.99, 1.96, 0.11, 0.28],
      [659.25, 2.08, 0.12, 0.28],
      [523.25, 2.22, 0.48, 0.34], // C5 final
    ];
    fanfare.forEach(([f, t, d, v]) => schedMelody(audioCtx, master, f, t, d, v ?? 0.30));

    // ── shimmer bell overtones on peak ──
    [2093, 3136].forEach((freq) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = "sine"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.09, now + 1.42);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
      o.connect(g); g.connect(master); o.start(now + 1.42); o.stop(now + 2.6);
    });

    // ── tabla accents ──
    [0.00, 0.14, 0.33, 1.06, 1.30, 1.42].forEach((t, i) =>
      schedTabla(audioCtx, master, t, i < 3 ? 78 : 64, i < 3 ? 0.22 : 0.18));
  }; // end go()

  // Resume AudioContext (handles browser autoplay restrictions) then play
  if (audioCtx.state === "suspended") {
    audioCtx.resume().then(go).catch(() => {});
  } else {
    go();
  }
}
