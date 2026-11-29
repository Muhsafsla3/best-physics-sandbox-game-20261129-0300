// TUMBLEYARD — config: arena, gravity, part catalogue, challenges.
// All parts are free; there is no price, no purchase, no network.
export const ARENA = { w: 1280, h: 800, groundY: 720, wall: 24 };
export const GRAVITY_MODES = [
  { name: 'Earth', label: 'Bumi 1x', g: 1500 },
  { name: 'Moon', label: 'Bulan 0.4x', g: 600 },
  { name: 'Zero-G', label: 'Nol-G', g: 0 },
];
export const PARTS = [
  { key: '1', id: 'plank', name: 'Wood Plank', shape: 'box', w: 120, h: 16, mass: 2, rest: 0.1, fric: 0.6, color: '#b07a3e', dark: '#8a5a26', breaks: true, breakImpulse: 260 },
  { key: '2', id: 'beam', name: 'Steel Beam', shape: 'box', w: 120, h: 18, mass: 8, rest: 0.05, fric: 0.5, color: '#7d8a99', dark: '#55606e', breaks: false },
  { key: '3', id: 'crate', name: 'Crate', shape: 'box', w: 52, h: 52, mass: 5, rest: 0.15, fric: 0.7, color: '#c98f3d', dark: '#9a6a24', breaks: false },
  { key: '4', id: 'ball', name: 'Bouncy Ball', shape: 'circle', r: 22, mass: 3, rest: 0.85, fric: 0.4, color: '#e5484d', dark: '#a92e33', breaks: false },
  { key: '5', id: 'wheel', name: 'Wheel', shape: 'circle', r: 26, mass: 4, rest: 0.3, fric: 0.9, color: '#2b2f36', dark: '#17191d', breaks: false },
  { key: '6', id: 'balloon', name: 'Balloon', shape: 'circle', r: 26, mass: 0.4, rest: 0.4, fric: 0.3, color: '#f2a541', dark: '#c47f1d', breaks: false, lift: 900, pops: true },
  { key: '7', id: 'bomb', name: 'Bomb', shape: 'circle', r: 20, mass: 4, rest: 0.2, fric: 0.5, color: '#22242a', dark: '#000000', breaks: false, fuse: 3 },
];
export const CHALLENGES = [
  { id: 'bridge', name: 'Bridge the Gap', short: '1. Bridge the Gap', goal: 'Rentangkan jembatan di atas jurang, tahan 3 peti 5 detik tanpa ada yang jatuh.', holdSeconds: 5 },
  { id: 'tower', name: 'Tower Topple', short: '2. Tower Topple', goal: 'Robohkan menara kaleng sampai peti bintang jatuh. Amunisi: 6 bola + 2 bom.', balls: 6, bombs: 2 },
  { id: 'ferry', name: 'Sky Ferry', short: '3. Sky Ferry', goal: 'Antar peti kargo ke platform tinggi pakai balon dan roda, tanpa jatuh.', holdSeconds: 3 },
];
export const GAP = { x0: 540, x1: 760 };
export const HIGH_PLATFORM = { x: 980, y: 300, w: 170, h: 18 };
export const STAR_CRATE_COLOR = '#ffd23f';
