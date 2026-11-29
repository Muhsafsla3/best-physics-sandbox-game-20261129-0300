// TUMBLEYARD — seeded RNG (mulberry32) so screenshot scenes are deterministic.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function pickColor(rng, colors) {
  return colors[Math.floor(rng() * colors.length) % colors.length];
}
export const BALLOON_COLORS = ['#f2a541', '#e5484d', '#4d9de0', '#7bc96f', '#b388eb', '#f26d9d'];
