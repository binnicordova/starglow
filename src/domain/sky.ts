import { CHALLENGE_LENGTH } from './challenge';

export interface StarPoint {
  x: number; // 0..1
  y: number; // 0..1
  size: number; // relative radius, 0.6..1.4
}

/** Mulberry32: tiny deterministic PRNG so a user's sky is stable across launches and devices. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * 75 star positions on a gentle spiral with jitter, so consecutive days sit close together and the
 * connecting line reads as one constellation instead of a scribble.
 */
export function constellation(seed: number, count = CHALLENGE_LENGTH): StarPoint[] {
  const rand = rng(seed);
  const turns = 2.2 + rand() * 0.8;
  const phase = rand() * Math.PI * 2;
  const points: StarPoint[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1);
    const angle = phase + t * turns * Math.PI * 2;
    const radius = 0.08 + t * 0.34;
    const jitter = 0.035;
    const x = 0.5 + Math.cos(angle) * radius + (rand() - 0.5) * jitter * 2;
    const y = 0.5 + Math.sin(angle) * radius + (rand() - 0.5) * jitter * 2;
    points.push({
      x: Math.min(0.96, Math.max(0.04, x)),
      y: Math.min(0.96, Math.max(0.04, y)),
      size: 0.6 + rand() * 0.8,
    });
  }
  return points;
}

export const MILESTONES = [1, 7, 14, 21, 30, 45, 60, 75] as const;

export function isMilestone(star: number): boolean {
  return (MILESTONES as readonly number[]).includes(star);
}

export const MAX_CONSTELLATION_NAME = 40;

/** Trimmed, single-spaced, at most 40 characters; empty means "not valid yet". */
export function cleanConstellationName(input: string): string {
  return input.replace(/\s+/g, ' ').trim().slice(0, MAX_CONSTELLATION_NAME).trim();
}
