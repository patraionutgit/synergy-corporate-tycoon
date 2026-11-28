/**
 * Placeholder sound effects synthesised with WebAudio (no asset files needed).
 * Replace with real samples later; keep the same function names.
 */
type Sfx = 'buy' | 'present' | 'claim' | 'pack' | 'promote' | 'error' | 'tap';

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

const SPECS: Record<Sfx, { notes: number[]; dur: number; type: OscillatorType; vol: number }> = {
  tap: { notes: [660], dur: 0.04, type: 'square', vol: 0.03 },
  buy: { notes: [523, 784], dur: 0.06, type: 'square', vol: 0.05 },
  present: { notes: [392, 523, 659], dur: 0.07, type: 'triangle', vol: 0.08 },
  claim: { notes: [659, 784, 1047], dur: 0.08, type: 'triangle', vol: 0.08 },
  pack: { notes: [330, 440, 554, 659], dur: 0.06, type: 'sawtooth', vol: 0.04 },
  promote: { notes: [523, 659, 784, 1047, 1319], dur: 0.12, type: 'triangle', vol: 0.09 },
  error: { notes: [220, 180], dur: 0.08, type: 'square', vol: 0.04 },
};

export function playSfx(name: Sfx, enabled: boolean): void {
  if (!enabled) return;
  const ac = audio();
  if (!ac) return;
  const spec = SPECS[name];
  let t = ac.currentTime;
  for (const f of spec.notes) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = spec.type;
    osc.frequency.value = f;
    gain.gain.setValueAtTime(spec.vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + spec.dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + spec.dur);
    t += spec.dur * 0.8;
  }
}
