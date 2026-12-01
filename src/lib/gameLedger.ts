import { auth } from './auth';
import { bus, Topics } from './bus';
import { cms } from './cms';
import { store } from './store';
import { supabase } from '../integrations/supabase/client';

let sharedAudioCtx: AudioContext | null = null;
let muted = false;

export function isGameSoundMuted(): boolean {
  return muted;
}

export function setGameSoundMuted(next: boolean): void {
  muted = next;
}

export function playGameTone(kind: 'tap' | 'spin' | 'win' | 'bigwin' | 'bust'): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    const ctx = sharedAudioCtx;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;

    const playNote = (freq: number, startOffset: number, dur: number, type: OscillatorType = 'sine', vol = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(vol, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur);
    };

    if (kind === 'tap') {
      playNote(520, 0, 0.06, 'triangle', 0.05);
    } else if (kind === 'spin') {
      playNote(360, 0, 0.08, 'sine', 0.05);
      playNote(480, 0.07, 0.08, 'sine', 0.04);
    } else if (kind === 'win') {
      playNote(523.25, 0, 0.12, 'triangle', 0.08);
      playNote(659.25, 0.08, 0.15, 'triangle', 0.09);
      playNote(783.99, 0.16, 0.22, 'triangle', 0.1);
    } else if (kind === 'bigwin') {
      playNote(523.25, 0, 0.12, 'triangle', 0.09);
      playNote(659.25, 0.08, 0.12, 'triangle', 0.09);
      playNote(783.99, 0.16, 0.14, 'triangle', 0.1);
      playNote(1046.5, 0.24, 0.35, 'triangle', 0.12);
    } else if (kind === 'bust') {
      playNote(240, 0, 0.14, 'sawtooth', 0.06);
      playNote(155, 0.12, 0.24, 'sawtooth', 0.06);
    }
  } catch {
    // Web Audio not permitted or unsupported — non-fatal
  }
}

export function validateAndDebitStake(gameKey: string, stake: number): boolean {
  const session = auth.getSession();
  if (!session) {
    bus.emit('auth:open_modal' as Parameters<typeof bus.emit>[0], 'login');
    return false;
  }
  if (!isFinite(stake) || stake <= 0) {
    cms.toast({ title: 'Invalid stake', body: 'Please enter a valid bet amount.', kind: 'alert' });
    return false;
  }
  const limits = store.getGameLimits(gameKey);
  if (stake < limits.min || stake > limits.max) {
    cms.toast({
      title: 'Bet out of range',
      body: `Allowed stake is ${store.currency}${limits.min} – ${store.currency}${limits.max.toLocaleString('en-IN')}.`,
      kind: 'alert',
    });
    return false;
  }
  if (store.balance < stake) {
    bus.emit(Topics.InsufficientBalance, true);
    cms.toast({
      title: 'Insufficient Balance',
      body: `You need ${store.currency}${stake.toFixed(0)} to place this bet.`,
      kind: 'alert',
    });
    return false;
  }
  return store.debit(stake);
}

export function creditAndRecordGameBet(opts: {
  game: string;
  stake: number;
  payout: number;
  multiplier: number;
  details: Record<string, unknown>;
}): void {
  const payout = Math.max(0, Math.round(opts.payout * 100) / 100);
  if (payout > 0) {
    store.credit(payout);
  }
  const session = auth.getSession();
  if (session?.userId) {
    supabase
      .from('bets')
      .insert({
        user_id: session.userId,
        bet_amount: opts.stake,
        win_amount: payout,
        multiplier: opts.multiplier,
        status: payout > 0 ? 'won' : 'lost',
        bet_details: { game: opts.game, ...opts.details },
      })
      .then(() => {})
      .catch(() => {});
  }
}

export function getLocalGameHistory<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(`b4bet:hist:${key}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function pushLocalGameHistory<T>(key: string, entry: T, cap = 30): T[] {
  const prev = getLocalGameHistory<T>(key);
  const next = [entry, ...prev].slice(0, cap);
  try {
    localStorage.setItem(`b4bet:hist:${key}`, JSON.stringify(next));
  } catch {
    // ignore storage quota
  }
  return next;
}
