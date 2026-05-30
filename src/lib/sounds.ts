let _ctx: AudioContext | null = null;

function ctx(): AudioContext {
  if (!_ctx) _ctx = new AudioContext();
  if (_ctx.state === "suspended") _ctx.resume();
  return _ctx;
}

export function primeAudio() {
  try { ctx(); } catch {}
}

// White noise buffer source
function noise(ac: AudioContext, duration: number) {
  const frames = Math.ceil(ac.sampleRate * (duration + 0.05));
  const buf    = ac.createBuffer(1, frames, ac.sampleRate);
  const data   = buf.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  return src;
}

// Shaped noise burst — sounds like stone/wood/bone depending on freq
function noiseBurst(
  ac: AudioContext,
  start: number,
  duration: number,
  gainPeak: number,
  filterFreq: number,
  filterQ = 1.5,
  filterType: BiquadFilterType = "bandpass",
) {
  const src    = noise(ac, duration);
  const filter = ac.createBiquadFilter();
  const g      = ac.createGain();

  filter.type            = filterType;
  filter.frequency.value = filterFreq;
  filter.Q.value         = filterQ;

  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gainPeak, start + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  src.connect(filter);
  filter.connect(g);
  g.connect(ac.destination);
  src.start(start);
  src.stop(start + duration + 0.05);
}

// Organic tone with natural decay (like a hollow bone resonance)
function organicTone(
  ac: AudioContext,
  freq: number,
  start: number,
  duration: number,
  gainPeak: number,
) {
  const osc = ac.createOscillator();
  const g   = ac.createGain();
  osc.connect(g);
  g.connect(ac.destination);
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, start);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.6, start + duration);
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gainPeak, start + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

// ─── Daily claim: bone/stone crack sequence ───────────────────────────────────
export function playRewardSound(isApex = false) {
  try {
    const ac  = ctx();
    const now = ac.currentTime;

    if (isApex) {
      // Apex day 7: deep stone impact + ascending bone resonances + rumble
      noiseBurst(ac, now,        0.18, 0.35, 180,  1.2, "lowpass");   // deep thud
      noiseBurst(ac, now + 0.05, 0.12, 0.22, 1800, 2.0);              // stone texture
      noiseBurst(ac, now + 0.10, 0.10, 0.18, 3200, 2.5);              // crack detail
      // Ascending bone resonances
      [220, 330, 440, 554, 659].forEach((f, i) => {
        organicTone(ac, f, now + 0.18 + i * 0.13, 0.5, 0.16 - i * 0.02);
      });
      // Low sub rumble tail
      noiseBurst(ac, now + 0.15, 0.6, 0.12, 90, 0.8, "lowpass");
    } else {
      // Normal claim: quick stone crack + hollow bone resonance
      noiseBurst(ac, now,        0.06, 0.28, 2800, 2.2);   // sharp crack
      noiseBurst(ac, now + 0.03, 0.10, 0.18, 900,  1.8);   // body thud
      organicTone(ac, 320, now + 0.04, 0.35, 0.14);         // bone ring
      organicTone(ac, 480, now + 0.07, 0.28, 0.10);         // overtone
    }
  } catch {}
}

// ─── RCON success: stone tap ──────────────────────────────────────────────────
export function playRconSuccess() {
  try {
    const ac  = ctx();
    const now = ac.currentTime;
    noiseBurst(ac, now,        0.05, 0.20, 3500, 2.8);   // click
    noiseBurst(ac, now + 0.04, 0.08, 0.12, 1400, 2.0);   // resonance
    organicTone(ac, 440, now + 0.03, 0.22, 0.08);
  } catch {}
}

// ─── RCON fail: low stone thud ────────────────────────────────────────────────
export function playRconFail() {
  try {
    const ac  = ctx();
    const now = ac.currentTime;
    noiseBurst(ac, now,        0.22, 0.28, 140,  0.9, "lowpass");   // deep thud
    noiseBurst(ac, now + 0.02, 0.12, 0.18, 420,  1.5);              // mid crunch
    organicTone(ac, 140, now, 0.30, 0.10);
  } catch {}
}

// ─── Notification: light stone ping ──────────────────────────────────────────
export function playNotification() {
  try {
    const ac  = ctx();
    const now = ac.currentTime;
    noiseBurst(ac, now, 0.04, 0.12, 4200, 3.5);
    organicTone(ac, 660, now, 0.18, 0.07);
  } catch {}
}

// ─── Games: Roll spin — reel deceleration clicks (pre-scheduled) ─────────────
export function playRollSpin() {
  try {
    const ac  = ctx();
    const now = ac.currentTime;
    const N   = 58;
    const dur = 3.2;
    for (let k = 1; k <= N; k++) {
      // Inverse quartic: clicks cluster at start (fast), spread at end (slow)
      const t    = dur * (1 - Math.pow(1 - k / N, 0.25));
      const pct  = k / N; // 0..1, slow at 1
      const freq = 2600 + (1 - pct) * 2800; // high-pitch when fast
      const gain = 0.04  + (1 - pct) * 0.06;
      noiseBurst(ac, now + t, 0.017, gain, freq, 4.8);
    }
  } catch {}
}

// ─── Games: Roll result ───────────────────────────────────────────────────────
export function playRollResult(won: boolean, isGreen = false) {
  try {
    const ac  = ctx();
    const now = ac.currentTime;
    if (!won) {
      // Loss: deep stone thud + descending tone
      noiseBurst(ac, now,        0.26, 0.32, 120,  0.85, "lowpass");
      noiseBurst(ac, now + 0.04, 0.14, 0.18, 400,  1.4);
      organicTone(ac, 140, now,        0.35, 0.11);
      organicTone(ac, 110, now + 0.05, 0.30, 0.08);
    } else if (isGreen) {
      // Rare green jackpot — epic ascending fanfare
      noiseBurst(ac, now,        0.12, 0.22, 220,  1.1, "lowpass");
      noiseBurst(ac, now + 0.06, 0.08, 0.12, 5500, 3.8);
      [220, 330, 440, 554, 659, 880, 1100].forEach((f, i) => {
        organicTone(ac, f, now + 0.08 + i * 0.11, 0.70 - i * 0.05, 0.18 - i * 0.015);
      });
    } else {
      // Normal win — quick ascending arpeggio
      noiseBurst(ac, now, 0.05, 0.13, 4000, 3.5);
      [330, 440, 554].forEach((f, i) => {
        organicTone(ac, f, now + i * 0.09, 0.42, 0.12);
      });
    }
  } catch {}
}

// ─── Games: Crash — bet placed, rocket launching ─────────────────────────────
export function playCrashStart() {
  try {
    const ac  = ctx();
    const now = ac.currentTime;
    noiseBurst(ac, now,        0.07, 0.11, 2200, 2.2);
    organicTone(ac, 220, now,        0.45, 0.08);
    organicTone(ac, 330, now + 0.12, 0.35, 0.07);
    organicTone(ac, 440, now + 0.22, 0.28, 0.06);
  } catch {}
}

// ─── Games: Crash tick — periodic tension beep, pitch scales with multiplier ─
export function playCrashTick(multiplier: number) {
  try {
    const ac  = ctx();
    const now = ac.currentTime;
    const t   = Math.min(1, (multiplier - 1) / 15); // 0..1 tension
    const freq = 1600 + t * 4800;
    const gain = 0.036 + t * 0.044;
    noiseBurst(ac, now, 0.013, gain, freq, 5.2);
  } catch {}
}

// ─── Games: Crash cashout — triumphant, scales with multiplier ───────────────
export function playCrashout(multiplier: number) {
  try {
    const ac  = ctx();
    const now = ac.currentTime;
    const t   = Math.min(1, (multiplier - 1) / 9);
    noiseBurst(ac, now, 0.06, 0.14 + t * 0.12, 3800 + t * 2200, 3.6);
    const base = 300 + t * 200;
    [base, base * 1.25, base * 1.5, base * 2].forEach((f, i) => {
      organicTone(ac, f, now + i * 0.075, 0.52, 0.12 + t * 0.06);
    });
  } catch {}
}

// ─── Games: Crash boom — dinosaur extinction impact ──────────────────────────
export function playCrashBoom() {
  try {
    const ac  = ctx();
    const now = ac.currentTime;
    noiseBurst(ac, now,        0.38, 0.48, 95,   0.65, "lowpass"); // earth impact
    noiseBurst(ac, now + 0.02, 0.20, 0.30, 390,  1.3);             // mid crunch
    noiseBurst(ac, now + 0.06, 0.10, 0.18, 2600, 2.8);             // sharp crack
    organicTone(ac, 98,  now,        0.58, 0.18);                   // deep rumble
    organicTone(ac, 52,  now + 0.03, 0.46, 0.16);                  // sub bass
    organicTone(ac, 140, now + 0.02, 0.40, 0.14);                  // mid resonance
  } catch {}
}

// ─── Daily claim: chest creak — plays immediately on button press ─────────────
export function playChestCreak() {
  try {
    const ac  = ctx();
    const now = ac.currentTime;

    // Wood thud — hands lifting the lid
    noiseBurst(ac, now,        0.10, 0.22, 140, 0.85, "lowpass");
    noiseBurst(ac, now + 0.02, 0.07, 0.15, 420, 1.6);

    // Wood creak — rising pitch as lid lifts
    const creak     = ac.createOscillator();
    const creakGain = ac.createGain();
    creak.connect(creakGain);
    creakGain.connect(ac.destination);
    creak.type = "sawtooth";
    creak.frequency.setValueAtTime(65, now);
    creak.frequency.exponentialRampToValueAtTime(185, now + 0.24);
    creakGain.gain.setValueAtTime(0, now);
    creakGain.gain.linearRampToValueAtTime(0.07, now + 0.03);
    creakGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.30);
    creak.start(now);
    creak.stop(now + 0.32);

    // Hinge squeak (subtle metallic)
    const squeak     = ac.createOscillator();
    const squeakGain = ac.createGain();
    squeak.connect(squeakGain);
    squeakGain.connect(ac.destination);
    squeak.type = "triangle";
    squeak.frequency.setValueAtTime(360, now + 0.09);
    squeak.frequency.exponentialRampToValueAtTime(560, now + 0.24);
    squeakGain.gain.setValueAtTime(0, now + 0.09);
    squeakGain.gain.linearRampToValueAtTime(0.042, now + 0.12);
    squeakGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    squeak.start(now + 0.09);
    squeak.stop(now + 0.28);
  } catch {}
}

// ─── Daily claim: chest reward — plays when API confirms reward ───────────────
export function playChestReward(isApex = false) {
  try {
    const ac  = ctx();
    const now = ac.currentTime;

    if (isApex) {
      // Deep resonant boom (treasure chest fully open)
      noiseBurst(ac, now,        0.28, 0.32, 105, 0.72, "lowpass");
      noiseBurst(ac, now + 0.04, 0.14, 0.22, 370, 1.4);

      // Dense golden coin cascade — 18 tinkles
      for (let i = 0; i < 18; i++) {
        const t    = i * 0.054 + (i % 3) * 0.007;
        const freq = 4400 + (i % 5) * 1300;
        const gain = 0.046 - i * 0.001;
        noiseBurst(ac, now + 0.06 + t, 0.018, gain, freq, 6.2);
      }

      // Grand ascending fanfare (full octave)
      [196, 262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => {
        organicTone(ac, f, now + 0.14 + i * 0.10, 0.64 - i * 0.04, 0.17 - i * 0.012);
      });

      // Golden shimmer tail
      noiseBurst(ac, now + 0.85, 0.38, 0.08, 6400, 4.0);
    } else {
      // Soft landing thud (lid fully open)
      noiseBurst(ac, now, 0.07, 0.13, 300, 1.4);

      // Coin jingle — 9 tinkles in two waves
      for (let i = 0; i < 9; i++) {
        const t    = i * 0.062 + (i > 4 ? 0.02 : 0);
        const freq = 3700 + (i % 4) * 950;
        noiseBurst(ac, now + 0.05 + t, 0.020, 0.041 - i * 0.003, freq, 5.6);
      }

      // Ascending reward arpeggio
      [330, 415, 523, 659].forEach((f, i) => {
        organicTone(ac, f, now + 0.09 + i * 0.11, 0.50, 0.14 - i * 0.015);
      });
    }
  } catch {}
}

// ─── UI: Light selection click ────────────────────────────────────────────────
export function playUIClick() {
  try {
    const ac  = ctx();
    const now = ac.currentTime;
    noiseBurst(ac, now, 0.022, 0.065, 4800, 5.5);
    organicTone(ac, 540, now, 0.04, 0.035);
  } catch {}
}
