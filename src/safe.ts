import { interpolate as _i } from 'remotion';
// Same as remotion's interpolate, but never crashes on a bad input range.
export function interpolate(v: number, inR: readonly number[], outR: readonly number[], opt?: Parameters<typeof _i>[3]): number {
  const a = Array.from(inR);
  for (let i = 1; i < a.length; i++) if (!(a[i] > a[i - 1])) a[i] = a[i - 1] + 0.001;
  return _i(v, a, outR, opt);
}
