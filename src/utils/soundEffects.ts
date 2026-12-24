export type AuctionSoundEffect = 'bid' | 'sold' | 'unsold' | 'spin' | 'tick' | 'undo';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playAuctionSound(effect: AuctionSoundEffect, enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playTone = (
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    endFreq?: number,
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + startOffset + duration);
    }
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  switch (effect) {
    case 'bid':
      playTone(660, 0, 0.09, 'triangle', 0.14);
      playTone(880, 0.06, 0.12, 'triangle', 0.12);
      break;
    case 'tick':
      playTone(980, 0, 0.045, 'sine', 0.06);
      break;
    case 'spin':
      playTone(420, 0, 0.04, 'square', 0.05, 580);
      break;
    case 'undo':
      playTone(440, 0, 0.12, 'triangle', 0.1, 280);
      break;
    case 'sold':
      // Resonant gavel thud + triumphant three-note chime
      playTone(130, 0, 0.18, 'triangle', 0.25, 58);
      playTone(523.25, 0.12, 0.18, 'triangle', 0.16);
      playTone(659.25, 0.22, 0.2, 'triangle', 0.16);
      playTone(783.99, 0.32, 0.38, 'triangle', 0.2);
      break;
    case 'unsold':
      // Double muted gavel knock descending
      playTone(150, 0, 0.14, 'triangle', 0.2, 70);
      playTone(260, 0.14, 0.22, 'sine', 0.12, 165);
      break;
  }
}
