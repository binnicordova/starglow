import { memo, useMemo } from 'react';
import Svg, { Circle, Defs, Polyline, RadialGradient, Stop } from 'react-native-svg';

import { constellation, seedFrom } from '../domain/sky';
import { colors } from './theme';

/**
 * The user's 75-star sky. Lit stars glow and are joined in the order they were lit;
 * unlit stars are faint points, so the shape is visible from Day 1.
 */
export const Sky = memo(function Sky({ seed, lit, size }: { seed: string; lit: number; size: number }) {
  const points = useMemo(() => constellation(seedFrom(seed)), [seed]);
  const line = points
    .slice(0, lit)
    .map((p) => `${(p.x * size).toFixed(1)},${(p.y * size).toFixed(1)}`)
    .join(' ');
  const unit = size / 100;

  return (
    <Svg
      width={size}
      height={size}
      accessibilityRole="image"
      accessibilityLabel={`${lit} of ${points.length} stars lit`}
    >
      <Defs>
        <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={colors.glow} stopOpacity="0.55" />
          <Stop offset="1" stopColor={colors.glow} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      {lit > 1 ? (
        <Polyline points={line} fill="none" stroke={colors.glow} strokeOpacity={0.35} strokeWidth={unit * 0.35} />
      ) : null}
      {points.map((p, i) => {
        const on = i < lit;
        const cx = p.x * size;
        const cy = p.y * size;
        const r = p.size * unit * (on ? 0.9 : 0.45);
        return on ? (
          <Circle key={i} cx={cx} cy={cy} r={r * 4} fill="url(#halo)" />
        ) : (
          <Circle key={i} cx={cx} cy={cy} r={r} fill={colors.mist} fillOpacity={0.35} />
        );
      })}
      {points.slice(0, lit).map((p, i) => (
        <Circle key={`c${i}`} cx={p.x * size} cy={p.y * size} r={p.size * unit * 0.9} fill={colors.starlight} />
      ))}
    </Svg>
  );
});
