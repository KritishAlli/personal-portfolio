// Draws the sky and the planet. The page works as a plain list of links without it.
const TAU = Math.PI * 2;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 1099px), (max-aspect-ratio: 5/4), (max-height: 649px)');

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };

function layer(size, scale, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = Math.ceil(size * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  g.translate(size / 2, size / 2);
  draw(g);
  return c;
}

/* ---------- Planet ---------- */
// Planet units: the ground is at radius 100, and the canvas spans -HALF..HALF.
const HALF = 140, INNER = 67, GROUND = 98;

function at(g, angle, radius, draw) {
  g.save();
  g.rotate(angle + Math.PI / 2);
  g.translate(0, -radius);
  draw();
  g.restore();
}

function drawCarving(g) {
  const bg = g.createRadialGradient(0, 0, 12, 0, 0, INNER + 3);
  bg.addColorStop(0, '#b5210c');
  bg.addColorStop(.45, '#5a1209');
  bg.addColorStop(1, '#1c0705');
  g.fillStyle = bg;
  g.beginPath(); g.arc(0, 0, INNER + 3, 0, TAU); g.fill();

  const key = [[0, 0], [0, 1], [.8, 1], [.8, .28], [.36, .28], [.36, .64], [.56, .64]];
  for (const [r, h, n, width] of [[54.5, 9, 26, 1.7], [43, 7.5, 24, 1.4], [33.5, 6, 22, 1.1]]) {
    const point = (u, v) => [Math.cos(u / n * TAU) * (r + v * h), Math.sin(u / n * TAU) * (r + v * h)];
    for (const [dx, color] of [[.7, '#0f0302'], [0, '#9a2d17']]) {
      g.save(); g.translate(dx, dx);
      g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'miter';
      g.beginPath();
      for (let i = 0; i < n; i++) key.forEach(([u, v], j) => g[j ? 'lineTo' : 'moveTo'](...point(i + u, v)));
      g.moveTo(r, 0); g.arc(0, 0, r, 0, TAU);
      g.stroke();
      g.restore();
    }
  }
}

function drawRock(g, rand) {
  g.fillStyle = '#0c0f08';
  g.beginPath(); g.arc(0, 0, GROUND, 0, TAU); g.arc(0, 0, INNER, 0, TAU, true); g.fill();
  const n = 19;
  for (let i = 0; i < n; i++) {
    let a = (i + rand() * .2) / n * TAU;
    const end = (i + .94 + rand() * .1) / n * TAU;
    const split = mix(76, 88, rand());
    for (const [r0, r1] of [[INNER + 1 - rand() * 2, split - .8], [split + .8, GROUND - 1]]) {
      const l = mix(17, 27, rand());
      const f = g.createRadialGradient(0, 0, r0, 0, 0, r1);
      f.addColorStop(0, `hsl(75 16% ${l - 7}%)`);
      f.addColorStop(1, `hsl(72 22% ${l + 6}%)`);
      g.fillStyle = f; g.strokeStyle = f; g.lineWidth = 2; g.lineJoin = 'round';
      const j = () => (rand() - .5) * .04;
      g.beginPath();
      g.arc(0, 0, r1 - 1, a + .025 + j(), end - .025 + j());
      g.arc(0, 0, r0 + 1, end - .03 + j(), a + .03 + j(), true);
      g.closePath(); g.fill(); g.stroke();
      for (let k = 0; k < 40; k++) {
        const t = mix(a + .04, end - .04, rand()), r = mix(r0 + 1, r1 - 1, rand());
        g.fillStyle = rand() < .5 ? 'rgb(0 0 0 / .22)' : 'rgb(190 190 130 / .13)';
        g.beginPath(); g.ellipse(Math.cos(t) * r, Math.sin(t) * r, 1.8 * rand() + .4, .7, t, 0, TAU); g.fill();
      }
    }
  }
}

function drawBlades(g, rand, count, colors, height) {
  g.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    at(g, rand() * TAU, GROUND - 1.5, () => {
      const h = height * mix(.45, 1, rand()), lean = (rand() - .5) * 4;
      g.strokeStyle = colors[Math.floor(rand() * colors.length)];
      g.lineWidth = mix(.4, .95, rand());
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0, -h * .6, lean, -h); g.stroke();
    });
  }
}

function drawGrass(g, rand) {
  const f = g.createRadialGradient(0, 0, INNER - 3, 0, 0, GROUND);
  f.addColorStop(0, '#0b2c0d'); f.addColorStop(.45, '#17611a');
  f.addColorStop(.85, '#3da51c'); f.addColorStop(1, '#a4ea32');
  g.fillStyle = f;
  g.beginPath(); g.arc(0, 0, GROUND, 0, TAU);
  const n = 34;
  g.moveTo(INNER + 2, 0);
  for (let i = n; i > 0; i--) {
    const a0 = i / n * TAU, a1 = (i - 1) / n * TAU, m = (a0 + a1) / 2, r = INNER - 3 - rand() * 3;
    if (i === n) g.lineTo(Math.cos(a0) * (INNER + 2), Math.sin(a0) * (INNER + 2));
    g.quadraticCurveTo(Math.cos(m) * r, Math.sin(m) * r, Math.cos(a1) * (INNER + 2), Math.sin(a1) * (INNER + 2));
  }
  g.fill('evenodd');
  for (let i = 0; i < 8000; i++) {
    const a = rand() * TAU, r = mix(INNER + 1, GROUND - 2, Math.sqrt(rand()));
    const light = (r - INNER) / (GROUND - INNER);
    g.strokeStyle = `hsl(${mix(125, 88, light)} 75% ${mix(12, 45, light) + (rand() - .5) * 18}% / .55)`;
    g.lineWidth = .7;
    const b = a + (rand() - .5) * .025;
    g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    g.lineTo(Math.cos(b) * (r + 2.6), Math.sin(b) * (r + 2.6)); g.stroke();
  }
  drawBlades(g, rand, 1700, ['#2f8f16', '#58bb1c', '#8edb2b', '#c9f25a'], 6.5);
  g.strokeStyle = '#d6ff72'; g.lineWidth = 1.1;
  g.beginPath(); g.arc(0, 0, GROUND - .5, 0, TAU); g.stroke();
}

// A single scalloped silhouette, with sweeping layers of sunlit foliage.
const TREE_SIZE = 90;
function drawTree(g, variant) {
  const [width, height, shadow, green, light] = [
    [1, 1, '#155137', '#459331', '#9bce40'],
    [-.93, 1.05, '#114f3b', '#318943', '#80c54a'],
    [1.06, .94, '#285b29', '#639e2c', '#b2d64c'],
  ][variant];
  g.scale(width, height);
  const paint = (color, path) => {
    g.fillStyle = color;
    g.fill(new Path2D(path));
  };
  paint(shadow, `M-2-13 Q-10-10-13-17 Q-20-19-15-26
    Q-15-32-8-32 C-5-39 5-38 8-33 Q16-34 15-26
    C21-21 16-15 11-15 Q8-10-2-13Z`);
  paint(green, `M-16-20 Q-18-23-15-26 Q-15-32-8-32
    C-5-39 5-38 8-33 Q16-34 15-26 Q19-23 16-19
    Q13-23 8-20 Q2-16-3-21 Q-8-16-12-20 Q-14-21-16-20Z`);
  paint(light, `M-15-26 Q-15-32-8-32 C-5-39 5-38 8-33
    Q15-34 15-27 Q10-31 5-27 Q0-23-5-28 Q-11-23-15-26Z`);
  paint('#daed77', 'M-7-32 Q-3-39 5-34 Q-1-35-7-32Z');

  // The tapered trunk forks into the shaded underside of the canopy.
  paint('#65371c', `M-5 1 Q-1-2-2-11 Q-2-14-10-19 Q-5-18-2-15
    Q-2-19-4-23 Q0-20 0-13 Q6-16 9-21 Q8-16 1-11 Q0-2 5 1Z`);
  paint('#bc7632', 'M-4 0 Q0-4-3-15 Q1-10-1 0Z');
}

const line = (g, points, close) => {
  g.beginPath(); points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
  if (close) g.closePath();
};
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

const CIRCLES_FLOWER = new Path2D('M-17-36Q0-66 17-36Q47-47 36-17Q66 0 36 17Q47 47 17 36Q0 66-17 36Q-47 47-36 17Q-66 0-36-17Q-47-47-17-36Z');

// What stands on each project's ground: base at 0,0, about 18 tall.
const FIGURES = {
  waymo(g) {
    g.fillStyle = '#fff'; box(g, -12, -9, 24, 7, 3); box(g, -7.5, -14, 14, 7, 3);
    g.fillStyle = '#17384a'; box(g, -5.8, -12.4, 5, 4, 1); box(g, .2, -12.4, 5, 4, 1); box(g, -2, -17, 4, 3, 1);
    dot(g, -7, -2.2, 2.6); dot(g, 7, -2.2, 2.6);
    g.fillStyle = '#5fe0ff'; box(g, 9, -7.5, 2.5, 2, 1);
  },
  cerberus(g, logo) {
    if (logo.complete && logo.naturalWidth) g.drawImage(logo, -12, -21.5, 24, 24);
  },
  circles(g) {
    // The app's yellow "You" flower, linked to two friends
    g.lineCap = 'round'; g.strokeStyle = '#fff6df'; g.lineWidth = .9;
    line(g, [[-11, -4], [0, -13], [11, -5], [-11, -4]]); g.stroke();
    g.fillStyle = '#c9f94f'; dot(g, -11, -4, 4);
    g.fillStyle = '#b197fc'; box(g, 7.2, -8.6, 7.6, 7.6, 2);
    const eyes = (x, y, s) => { g.fillStyle = '#161615'; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(x + d * s, y, s * .45, s, 0, 0, TAU); g.fill(); } };
    eyes(-11, -4.5, 1.2); eyes(11, -5.2, 1.2);
    g.save(); g.translate(0, -13.5); g.rotate(-.28); g.scale(.17, .17);
    g.fillStyle = '#ffda37'; g.fill(CIRCLES_FLOWER);
    eyes(0, -6, 9);
    g.strokeStyle = '#161615'; g.lineWidth = 5; g.beginPath(); g.moveTo(-18, 5); g.bezierCurveTo(-13, 22, 13, 22, 18, 5); g.stroke();
    g.restore();
  },
  reel(g) {
    g.fillStyle = '#25102c'; box(g, -6, -20, 12, 20, 2.5);
    g.fillStyle = '#ff7fb5'; box(g, -4.6, -18, 9.2, 15, 1);
    g.fillStyle = '#fff'; line(g, [[-2, -14], [3, -10.5], [-2, -7]], true); g.fill();
  },
  more(g) {
    for (const [x, h, c] of [[-7, 11, '#ff8adf'], [0, 17, '#ffe45c'], [7, 12, '#8fd8ff']]) {
      g.strokeStyle = '#3f9a1c'; g.lineWidth = 1.3; line(g, [[x * .6, 0], [x, -h]]); g.stroke();
      g.fillStyle = c; for (let i = 0; i < 5; i++) dot(g, x + Math.cos(i / 5 * TAU) * 2.6, -h + Math.sin(i / 5 * TAU) * 2.6, 2);
      g.fillStyle = '#7a2a00'; dot(g, x, -h, 1.5);
    }
  },
};

const stage = document.getElementById('stage');
const canvas = document.getElementById('planet');
const core = document.getElementById('core');
const projects = [...document.querySelectorAll('#projects a')].map((link, i, all) => ({
  link,
  angle: i / all.length * TAU - TAU / 4,
  half: TAU / all.length / 2,
  label: link.dataset.label,
  slug: link.dataset.figure,
  figure: FIGURES[link.dataset.figure] || FIGURES.more,
  logo: Object.assign(new Image(), { onload: () => { dirty = true; }, src: link.dataset.logo }),
  growth: .3,
  target: .3,
  // Trees share the ground with the figure. at: position within the plot, start: growth at which it sprouts
  trees: [{ at: -.62, start: [.02, .4][i % 2], size: 1.05 }, { at: .62, start: [.45, .05][i % 2], size: .95 }, { at: 1, start: .72, size: .8 }],
}));
// zoom runs from 0 (the whole planet) to 1 (standing on the focused project's plot)
const planet = { angle: 0, spin: 0, open: 0, zoom: 0, selected: null, focus: null, dragging: false, turning: 0, bloom: 0, bloomFrom: 0 };
const info = document.getElementById('info');
const root = document.documentElement;
const g = canvas.getContext('2d');
let k, px, art, detail, wide = false, ratio = 1, goal = null, flight = null;

// The art is painted once per size, then reused. The same seed gives the same planet at any size.
function* paintArt(scale) {
  const rand = rng(12), a = {};
  a.rock = layer(HALF * 2, scale, c => { drawBlades(c, rand, 700, ['#3b3a17', '#55521f', '#2b2c12'], 3.5); drawRock(c, rand); drawCarving(c); });
  yield;
  a.grass = layer(HALF * 2, scale, c => drawGrass(c, rand));
  yield;
  a.trees = [0, 1, 2].map(variant => layer(TREE_SIZE, scale, c => drawTree(c, variant)));
  return a;
}
const finish = steps => { let s; do s = steps.next(); while (!s.done); return s.value; };

// A sharper copy for zooming in, painted in idle moments
const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
function paintDetail(steps = paintArt(9)) {
  idle(() => {
    const s = steps.next();
    if (s.done) { detail = s.value; dirty = true; } else paintDetail(steps);
  });
}

function resizePlanet() {
  const size = Math.min(2000, Math.round(stage.clientWidth * Math.min(devicePixelRatio || 1, 2)));
  if (size && size !== px) {
    px = size;
    k = px / (HALF * 2);
    art = finish(paintArt(k));
  }
  fitCanvas();
}

// The canvas sits on the stage, and covers the window while zoomed
function fitCanvas() {
  const w = root.clientWidth, h = innerHeight;
  ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(6e6 / (w * h)));
  canvas.classList.toggle('wide', wide);
  const cw = wide ? Math.round(w * ratio) : px, ch = wide ? Math.round(h * ratio) : px;
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  if (planet.focus) frameFocus();
}

// Choose a view that fits the project above ground and its text in the earth below
function frameFocus() {
  const h = innerHeight, sky = 39, ground = GROUND - INNER;
  const text = info.firstElementChild.offsetHeight + 34;
  const u = clamp((h - text) / (sky + ground), 3.1, 9);
  const horizon = Math.max(0, (h - text - u * (sky + ground)) / 2) + u * sky;
  goal = { x: root.clientWidth / 2, y: horizon + u * GROUND, u };
  info.style.paddingTop = horizon + u * ground + 14 + 'px';
}

// Letters follow the curve, and flip on the lower half so they always read upright
function drawLabel(p) {
  const facing = Math.sin(p.angle + planet.angle), flip = facing > 0;
  g.save();
  g.rotate(p.angle + planet.angle + (flip ? -TAU / 4 : TAU / 4));
  // Small on the rim, but never under about 10.5 real pixels on phones
  const size = mix(Math.max(6.5, 10.5 / (stage.clientWidth / (HALF * 2))), 6.5, planet.zoom);
  g.font = `700 ${size}px Comfortaa, "Arial Rounded MT Bold", sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.globalAlpha = p === planet.selected ? 1 : .94;
  const radius = 83, letters = [...p.label], widths = letters.map(c => g.measureText(c).width + .1);
  let x = -widths.reduce((a, b) => a + b) / 2;
  g.lineJoin = 'round'; g.lineWidth = mix(2.2, 1.1, planet.zoom); g.strokeStyle = 'rgb(8 20 4 / .75)';
  g.fillStyle = p === planet.selected ? '#ffd23f' : '#fff6df';
  const place = letters.map((c, i) => { const mid = x + widths[i] / 2; x += widths[i]; return [c, mid / radius * (flip ? -1 : 1)]; });
  for (const paint of ['strokeText', 'fillText']) for (const [c, a] of place) {
    g.save(); g.rotate(a); g.translate(0, flip ? radius : -radius); g[paint](c, 0, 0); g.restore();
  }
  g.restore();
}

// One last growth once all the ground is green: wildflowers open and the smallest trees fill out
const BLOSSOM = new Path2D();
for (let i = 0; i < 5; i++) {
  const x = Math.cos(i / 5 * TAU) * 1.15, y = Math.sin(i / 5 * TAU) * 1.15;
  BLOSSOM.moveTo(x + .95, y); BLOSSOM.arc(x, y, .95, 0, TAU);
}
const wildflowers = (() => {
  const rand = rng(8), n = 44, colors = ['#ff8adf', '#ffe45c', '#8fd8ff', '#fff6df'];
  return Array.from({ length: n }, (_, i) => ({
    angle: (i + rand() * .8) / n * TAU,
    // Near either edge of the grass, clear of the names
    radius: rand() < .25 ? mix(70, 75, rand()) : mix(90, 97, rand()),
    size: mix(.7, 1.2, rand()),
    color: colors[Math.floor(rand() * colors.length)],
  }));
})();

// The growth spreads both ways around the planet from the last plot to turn green
function bloomAt(angle) {
  const turn = angle - planet.bloomFrom, away = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) / Math.PI;
  return clamp((planet.bloom - away * .7) / .3);
}

function drawWildflowers(g) {
  for (const f of wildflowers) {
    const t = bloomAt(f.angle);
    if (!t) continue;
    const s = f.size * (1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2); // overshoots a little, then settles
    at(g, f.angle, f.radius, () => {
      g.scale(s, s);
      g.fillStyle = f.color; g.fill(BLOSSOM);
      g.fillStyle = '#7a2a00'; dot(g, 0, 0, .75);
    });
  }
}

function drawPlanet(time) {
  const { rock, grass, trees } = (wide && detail) || art;
  const zoom = planet.zoom;
  const put = (img, size) => g.drawImage(img, -size / 2, -size / 2, size, size);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  if (wide) {
    const b = stage.getBoundingClientRect(), u = b.width / (HALF * 2);
    const x = mix(b.left + b.width / 2, goal.x, zoom), y = mix(b.top + b.height / 2, goal.y - info.scrollTop, zoom);
    const scale = mix(u, goal.u, zoom) * ratio;
    g.setTransform(scale, 0, 0, scale, x * ratio, y * ratio);
  } else g.setTransform(k, 0, 0, k, px / 2, px / 2);

  // Shadow lifts the planet off the sky
  const halo = g.createRadialGradient(0, 0, 90, 0, 0, 132);
  halo.addColorStop(0, 'rgb(12 0 0 / .75)'); halo.addColorStop(1, 'rgb(12 0 0 / 0)');
  g.fillStyle = halo; dot(g, 0, 0, 132);

  g.save();
  g.rotate(planet.angle);
  put(rock, HALF * 2);

  // Grass spreads from the middle of each plot until it meets its neighbours
  g.save();
  g.beginPath();
  for (const p of projects) {
    const w = p.half * mix(.45, 1.04, smooth(p.growth));
    g.moveTo(Math.cos(p.angle - w) * 60, Math.sin(p.angle - w) * 60);
    g.arc(0, 0, 112, p.angle - w * .97, p.angle + w * .97);
    g.arc(0, 0, 60, p.angle + w, p.angle - w, true);
    g.closePath();
  }
  g.clip();
  put(grass, HALF * 2);
  g.restore();
  if (planet.bloom) drawWildflowers(g);

  projects.forEach((p, i) => {
    p.trees.forEach((t, j) => {
      const a = p.angle + t.at * p.half;
      const s = smooth((p.growth - t.start) / .28) * mix(t.size, Math.max(1, t.size), smooth(bloomAt(a)));
      if (s < .02) return;
      at(g, a, GROUND, () => { g.rotate(Math.sin(time * 1.3 + a * 5) * .025); g.scale(s, s); put(trees[(i + j) % 3], TREE_SIZE); });
    });
    p.lift = mix(p.lift || 0, p === planet.selected ? 1 : 0, .2);
    at(g, p.angle, GROUND, () => { const s = 1.08 + p.lift * .14; g.scale(s, s); p.figure(g, p.logo); });

    // Seeds of energy leave the core while a plot is growing
    if (p.target - p.growth > .01) for (let n = 0; n < 4; n++) {
      const t = (time * .9 + n * .27) % 1;
      at(g, p.angle + (n - 1.5) * .24, mix(26, 92, t), () => {
        const f = g.createLinearGradient(0, -3, 0, 15);
        f.addColorStop(0, '#fff2a0'); f.addColorStop(.25, '#ff7a1c'); f.addColorStop(1, 'rgb(255 60 0 / 0)');
        g.fillStyle = f; g.globalAlpha = Math.sin(t * Math.PI);
        g.beginPath(); g.moveTo(0, 15); g.quadraticCurveTo(-5, 0, 0, -3); g.quadraticCurveTo(5, 0, 0, 15); g.fill();
      });
    }
  });
  g.restore();

  // Fixed light: sun from the upper right, moon from the lower left
  g.globalCompositeOperation = 'source-atop';
  const shade = g.createLinearGradient(70, -70, -80, 80);
  shade.addColorStop(0, 'rgb(255 200 60 / .16)'); shade.addColorStop(.45, 'rgb(0 0 0 / 0)'); shade.addColorStop(1, 'rgb(4 18 48 / .42)');
  g.fillStyle = shade; g.fillRect(-HALF, -HALF, HALF * 2, HALF * 2);
  g.globalCompositeOperation = 'lighter';
  const rim = g.createRadialGradient(70, -70, 0, 70, -70, 75);
  rim.addColorStop(0, 'rgb(255 235 130 / .85)'); rim.addColorStop(1, 'rgb(255 180 40 / 0)');
  g.strokeStyle = rim; g.lineWidth = 1.8;
  g.beginPath(); g.arc(0, 0, GROUND, -TAU * .29, TAU * .04); g.stroke();
  g.globalCompositeOperation = 'source-over';
  projects.forEach(drawLabel);

  // The core rises and opens around the logo of the selected project
  const open = smooth(planet.open) * (1 - zoom), stacked = narrow.matches;
  if (!stacked && open) {
    const dim = g.createRadialGradient(0, 8, 20, 0, 0, INNER - 1);
    dim.addColorStop(0, `rgb(26 4 2 / ${.94 * open})`); dim.addColorStop(.8, `rgb(26 4 2 / ${.86 * open})`); dim.addColorStop(1, 'rgb(26 4 2 / 0)');
    g.fillStyle = dim; dot(g, 0, 0, INNER - 1);
  }
  if (zoom) {
    // Quiet the carvings so the text reads clearly in the earth
    const dark = g.createRadialGradient(0, 0, 0, 0, 0, INNER);
    dark.addColorStop(0, `rgb(24 4 3 / ${.93 * zoom})`); dark.addColorStop(.94, `rgb(24 4 3 / ${.92 * zoom})`); dark.addColorStop(1, `rgb(24 4 3 / ${.5 * zoom})`);
    g.fillStyle = dark; dot(g, 0, 0, INNER);
  }
  g.save();
  g.translate(0, (stacked ? 0 : -23.8 * open) + 22 * zoom);
  const size = mix(1, stacked ? 1.55 : 1.12, open) * (1 + Math.sin(time * 1.7) * .02);
  g.scale(size, size);
  g.globalCompositeOperation = 'lighter';
  const reach = mix(48, 34, open);
  const glow = g.createRadialGradient(0, 0, 10, 0, 0, reach);
  glow.addColorStop(0, 'rgb(255 90 10 / .95)'); glow.addColorStop(.45, 'rgb(230 30 5 / .5)'); glow.addColorStop(1, 'rgb(200 10 0 / 0)');
  g.fillStyle = glow; dot(g, 0, 0, reach);
  g.globalCompositeOperation = 'source-over';
  g.save(); g.rotate(time * -.12);
  for (const [r, rx, ry, turn, c] of [[21, 4, 6, 0, '#d92a0c'], [19, 4, 6, .5, '#ff6a1a'], [17.5, 3.6, 5, 0, '#ffb02e']]) {
    g.fillStyle = c;
    for (let i = 0; i < 16; i++) { g.save(); g.rotate((i + turn) / 16 * TAU); g.beginPath(); g.ellipse(0, -r, rx, ry, 0, 0, TAU); g.fill(); g.restore(); }
  }
  g.restore();
  const f = g.createRadialGradient(-4, -5, 1, 0, 0, 20);
  f.addColorStop(0, '#fff6b8'); f.addColorStop(.6, '#ffd84a'); f.addColorStop(1, '#ff9d1e');
  g.fillStyle = f; dot(g, 0, 0, 18.8);
  g.fillStyle = '#c4420a'; g.globalAlpha = 1 - open;
  for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.beginPath(); g.ellipse(0, -8.6, 2.5, 5, 0, 0, TAU); g.fill(); }
  dot(g, 0, 0, 2.2);
  g.restore();

  // Keep the real links on top of their plots
  const radius = stage.clientWidth * 101 / (HALF * 2);
  for (const p of projects) p.link.style.transform = `translate(-50%, -50%) rotate(${p.angle + planet.angle + TAU / 4}rad) translateY(${-radius}px)`;
}

/* ---------- Sky ---------- */
const lattice = (() => {
  const rand = rng(5), v = Array.from({ length: 4096 }, rand);
  return (x, y) => v[((x & 63) + (y & 63) * 64)];
})();
function noise(x, y, octaves = 5) {
  let sum = 0, amp = .5;
  for (let o = 0; o < octaves; o++) {
    const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), w = smooth(y - j);
    sum += amp * mix(mix(lattice(i, j), lattice(i + 1, j), u), mix(lattice(i, j + 1), lattice(i + 1, j + 1), u), w);
    x = x * 2.03 + 17; y = y * 2.03 + 9; amp *= .5;
  }
  return sum;
}

function drawRays(g, x, y, r, n, color, reach) {
  g.save(); g.translate(x, y);
  const f = g.createRadialGradient(0, 0, r * .6, 0, 0, r * reach);
  f.addColorStop(0, `rgb(${color} / .3)`); f.addColorStop(1, `rgb(${color} / 0)`);
  g.fillStyle = f;
  for (let i = 0; i < n; i++) {
    g.rotate(TAU / n);
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * reach, -TAU / n / 4, TAU / n / 4); g.fill();
  }
  g.restore();
}

function drawSun(g, x, y, r) {
  g.save();
  g.globalCompositeOperation = 'lighter';
  const f = g.createRadialGradient(x, y, 0, x, y, r * 2.6);
  f.addColorStop(0, 'rgb(255 140 20 / .5)'); f.addColorStop(1, 'rgb(255 90 0 / 0)');
  g.fillStyle = f; dot(g, x, y, r * 2.6);
  drawRays(g, x, y, r, 40, '255 190 60', 2.9);
  g.globalCompositeOperation = 'source-over';
  g.translate(x, y);
  for (const [n, d, s, c] of [[12, .8, .15, '#d99a1599'], [12, .6, .15, '#eeb41f'], [16, .47, .105, '#c97f0e'], [16, .4, .1, '#ffd02e'], [12, .27, .08, '#e59a12'], [12, .2, .07, '#ffe04a']]) {
    g.fillStyle = c;
    for (let i = 0; i < n; i++) {
      g.save(); g.rotate((i + (s < .15 ? .5 : 0)) / n * TAU); g.translate(0, -d * r); g.scale(r, r);
      g.beginPath();
      for (const [px, py, q] of [[0, -s * .75, .62], [-s * .6, 0, .6], [s * .6, 0, .6]]) { g.moveTo(px + s * q, py); g.arc(px, py, s * q, 0, TAU); }
      g.moveTo(-s * .4, 0); g.lineTo(s * .4, 0); g.lineTo(0, s * 1.6);
      g.fill(); g.restore();
    }
  }
  const c = g.createRadialGradient(0, 0, 0, 0, 0, r * .24);
  c.addColorStop(0, '#fff'); c.addColorStop(.4, '#fff7c0'); c.addColorStop(1, 'rgb(255 220 60 / 0)');
  g.fillStyle = c; dot(g, 0, 0, r * .24);
  g.restore();
}

function drawMoon(g, x, y, r) {
  g.save();
  g.globalCompositeOperation = 'lighter';
  const f = g.createRadialGradient(x, y, r * .5, x, y, r * 3);
  f.addColorStop(0, 'rgb(10 90 200 / .75)'); f.addColorStop(1, 'rgb(0 40 120 / 0)');
  g.fillStyle = f; dot(g, x, y, r * 3);
  drawRays(g, x, y, r, 44, '50 150 255', 2.5);
  g.globalCompositeOperation = 'source-over';
  g.translate(x, y);
  // Nested crescents curl into a spiral
  let cx = 0, cy = 0, q = r;
  for (let i = 0; i < 3; i++) {
    const l = g.createLinearGradient(cx, cy - q, cx, cy + q);
    l.addColorStop(0, '#0d5fb5'); l.addColorStop(1, '#4cc0ff');
    g.fillStyle = l; g.shadowColor = '#2f9dff'; g.shadowBlur = 18; dot(g, cx, cy, q);
    g.shadowBlur = 0; g.fillStyle = '#0a4c97'; dot(g, cx + q * .06, cy - q * .2, q * .78);
    cy += q * .1; q *= .42;
  }
  g.restore();
}

// Scrollwork clouds, made from overlapping curls
function drawCloud(g, x, y, s, angle, from, to) {
  g.save(); g.translate(x, y); g.rotate(angle); g.scale(s, s);
  const f = g.createLinearGradient(-32, 0, 32, 0);
  f.addColorStop(0, from); f.addColorStop(1, to);
  for (const [cx, cy, r, d] of [[-26, 5, 6, 1], [25, 5, 7, -1], [-14, -2, 10, 1], [14, -1, 10, -1], [0, -8, 13, 1], [2, 7, 9, -1]]) {
    g.fillStyle = f; dot(g, cx, cy, r);
    g.strokeStyle = 'rgb(255 245 225 / .75)'; g.lineWidth = 1.5; g.lineCap = 'round';
    g.beginPath();
    for (let t = 0; t <= 1; t += .04) g.lineTo(cx + Math.cos(d * t * 10) * r * .82 * (1 - t), cy + Math.sin(d * t * 10) * r * .82 * (1 - t));
    g.stroke();
  }
  g.restore();
}

let skySize = '';
function drawSky() {
  const canvas = document.getElementById('sky');
  const w = document.body.clientWidth, h = document.body.offsetHeight;
  if (skySize === (skySize = `${w}x${h}`)) return;
  const q = Math.min(1.5, devicePixelRatio || 1);
  canvas.width = w * q; canvas.height = h * q;
  const g = canvas.getContext('2d');
  g.scale(q, q);

  const small = w < 700, stacked = narrow.matches;
  const landscape = matchMedia('(orientation: landscape) and (max-height: 649px)').matches;
  const sun = landscape ? [w - 12, 12, 45] : small ? [w - 12, 15, 43] : stacked ? [w - 48, 48, 84] : [w - 122, 122, 84];
  const moon = landscape ? [10, h - 10, 27] : small ? [16, h - 26, 28] : stacked ? [84, h - 80, 50] : [150, h - 150, 62];

  // Smoky base, painted small and stretched so it stays soft
  const step = 6, bw = Math.ceil(w / step), bh = Math.ceil(h / step);
  const base = document.createElement('canvas'); base.width = bw; base.height = bh;
  const bg = base.getContext('2d'), img = bg.createImageData(bw, bh);
  for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) {
    const x = i * step, y = j * step;
    const warp = noise(x / 330, y / 330, 2) * 3.6;
    const n = clamp((noise(x / 260 + warp, y / 150 + warp * .6) - .2) * 1.65 + (noise(x / 46 + warp * 4, y / 22 + warp * 3, 2) - .37) * .5);
    const east = smooth(x / w * 1.25 - .25);
    const nearSun = smooth(1 - Math.hypot(x - sun[0], y - sun[1]) / (small ? 260 : stacked ? 400 : 600));
    const nearMoon = smooth(1 - Math.hypot(x - moon[0], y - moon[1]) / (small ? 260 : 520));
    const dark = smooth(1 - Math.hypot(x, y) / (small ? 300 : 620));
    let R = mix(48, 158 + east * 34, n) + nearSun * mix(60, 130, n);
    let G = mix(5, 22 + east * 38, n) + nearSun * mix(22, 84, n);
    let B = mix(6, 8, n) + nearSun * 6;
    const m = Math.max(dark * .85, nearMoon * .95);
    R = mix(R, 8 + n * 26, m); G = mix(G, 5 + n * 10 + nearMoon * 16, m); B = mix(B, 12 + nearMoon * 44, m);
    img.data.set([R, G, B, 255], (j * bw + i) * 4);
  }
  bg.putImageData(img, 0, 0);
  g.imageSmoothingQuality = 'high';
  g.drawImage(base, 0, 0, w, h);

  // Dry brush strokes that follow the smoke, batched into a few brushes to stay quick
  const rand = rng(21), brushes = new Map();
  for (let i = 0, count = w * h / 260; i < count; i++) {
    let x = rand() * w, y = rand() * h;
    const d = Math.hypot(x - moon[0], y - moon[1]) / 520;
    const warm = x > w * .6 || Math.hypot(x - sun[0], y - sun[1]) < 480;
    const color = d < 1 && rand() > d ? '60 120 210' : rand() < .4 ? '20 0 0' : warm ? '255 130 24' : '255 70 24';
    const alpha = { '60 120 210': .05, '20 0 0': .22 }[color] || .13;
    const id = `${color}|${(Math.ceil(rand() * 4) / 4 * alpha).toFixed(3)}|${[.6, 1.1, 2, 3.4][Math.floor(rand() ** 2 * 4)]}`;
    if (!brushes.has(id)) brushes.set(id, new Path2D());
    const path = brushes.get(id);
    path.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      const a = (noise(x / 300 + 40, y / 300, 2) - .38) * 7 - .35;
      x += Math.cos(a) * 14; y += Math.sin(a) * 14; path.lineTo(x, y);
    }
  }
  g.lineCap = 'round';
  for (const [id, path] of brushes) {
    const [color, alpha, width] = id.split('|');
    g.strokeStyle = `rgb(${color} / ${alpha})`; g.lineWidth = width; g.stroke(path);
  }
  g.fillStyle = "rgb(24 3 10 / .27)";
  g.fillRect(0, 0, w, h);

  drawSun(g, ...sun);
  drawMoon(g, ...moon);
  const clouds = landscape ? [] : small
    ? [[35, 29, .6, .2, '#ff9a4d', '#c65bd0'], [w - 34, h - 20, .56, -.4, '#ffd75e', '#d24fc4']]
    : stacked
      ? [[w * .16, 70, .9, -.25, '#8a5cf0', '#f08a6a'], [w * .88, h - 130, 1, -.5, '#c552e8', '#ffd75e']]
      : [[w * .7, 58, .85, .35, '#ffc35e', '#e0569c'], [w * .92, h * .6, 1.2, -.5, '#c552e8', '#ffd75e'], [w * .24, h - 86, .9, .4, '#6a55f0', '#d9a07a']];
  for (const c of clouds) drawCloud(g, ...c);
}

/* ---------- Run ---------- */
const motion = document.getElementById('motion');
let paused = still.matches, last = 0, clock = 0, dirty = true, closing;

function select(p) {
  clearTimeout(closing);
  if (p === planet.selected) return;
  planet.selected = p;
  dirty = true;
  core.classList.toggle('open', !!p);
  if (!p) return;
  if (p.target < 1) planet.bloomFrom = p.angle;
  p.target = 1;

  core.querySelector('img').src = p.logo.src;
  core.querySelector('.text strong').textContent = p.link.querySelector('strong').textContent;
  core.querySelector('.text span').textContent = p.link.querySelector('span').textContent;
}

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(.05, (now - last) / 1000 || 0);
  last = now;
  if (panel.open || (paused && !dirty)) return;
  dirty = false;
  if (paused) {
    // No animation: jump straight to where things are heading
    planet.open = planet.selected ? 1 : 0;
    planet.spin = 0;
    if (flight) fly(1);
    for (const p of projects) { p.growth = p.target; p.lift = p === planet.selected ? 1 : 0; }
  } else {
    clock += dt;
    planet.open += clamp((planet.selected ? 1 : 0) - planet.open, -dt * 4, dt * 4);
    for (const p of projects) p.growth += clamp(p.target - p.growth, 0, dt * .55);
    if (flight) fly(dt / flight.time);
    else if (!planet.dragging && !planet.focus) {
      // Drifts on its own, and holds still while a project is open
      if (planet.turning) planet.spin += (planet.turning * 1.8 - planet.spin) * Math.min(1, dt * 5);
      else planet.spin += ((planet.selected ? 0 : .035) - planet.spin) * Math.min(1, dt * (planet.selected ? 5 : 1.4));
      planet.angle += planet.spin * dt;
    }
  }
  // Wait for the whole planet to be in view, so the last growth isn't missed
  if (planet.bloom < 1 && !planet.focus && !flight && projects.every(p => p.growth >= 1)) planet.bloom = paused ? 1 : Math.min(1, planet.bloom + dt / 2.4);
  drawPlanet(clock);
}

const panel = document.querySelector('dialog');
const content = document.getElementById('content');
const title = document.getElementById('panel-title');

function showPanel(heading, ...nodes) {
  clearTimeout(closing);
  title.textContent = heading;
  content.replaceChildren(...nodes);
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  panel.querySelector('button').focus({ preventScroll: true });
}

// The project list folds out under its button, and each row goes straight to the project
const browse = document.getElementById('browse');
const list = document.getElementById('list');

function toggleList(open) {
  browse.setAttribute('aria-expanded', open);
  list.classList.toggle('open', open);
}

function buildList() {
  list.firstElementChild.append(...projects.map(p => {
    const item = document.createElement('li'), row = document.createElement('a');
    const image = p.logo.cloneNode();
    image.alt = '';
    row.href = p.link.href;
    row.append(image, p.link.querySelector('strong').textContent);
    item.append(row);
    return item;
  }));
  // Starts unfolded, without animating, wherever it has its own space beside the planet
  toggleList(!narrow.matches);
  for (const animation of list.getAnimations()) animation.finish();
  browse.onclick = () => toggleList(!list.classList.contains('open'));
  // On small screens it covers the planet, so a tap elsewhere folds it away
  addEventListener('pointerdown', e => { if (narrow.matches && !browse.contains(e.target) && !list.contains(e.target)) toggleList(false); });
  document.querySelector('header').addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !list.classList.contains('open')) return;
    toggleList(false);
    browse.focus();
  });
}

function action(text, href) {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = text + ' ↗';
  return a;
}

/* Visiting a project: the planet turns it to the top while the camera comes down to it.
   The address holds the current project, so Back zooms out and each project has its own link. */
let visited = false, returnTo = null;
const ease = t => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };

function showProject(p) {
  returnTo = p.link;
  if (location.hash === '#' + p.slug) return followAddress();
  visited = true;
  location.hash = p.slug;
}

function leaveProject() {
  if (visited) { visited = false; return history.back(); }
  history.replaceState(null, '', location.pathname + location.search);
  followAddress();
}

function followAddress() {
  const p = projects.find(q => '#' + q.slug === location.hash) || null;
  if (p === planet.focus) return;
  if (p) enter(p); else zoomOut();
}

function enter(p) {
  panel.close();
  select(p);
  planet.focus = p;
  planet.dragging = false;

  const heading = document.createElement('h2');
  heading.id = 'info-title';
  heading.tabIndex = -1;
  heading.textContent = p.link.querySelector('strong').textContent;
  const links = document.createElement('p');
  if (p.slug === 'waymo') {
    links.append(action('Try the calculator', p.link.href),
      action('View source', 'https://github.com/KritishAlli/interactive-waymo-map'));
  } else {
    links.append(action({ circles: 'Open Circles', more: 'Browse GitHub' }[p.slug] || 'View source', p.link.href));
  }
  const back = document.createElement('button');
  back.className = 'back';
  back.textContent = '← Back to the planet';
  back.onclick = leaveProject;
  info.firstElementChild.replaceChildren(heading, p.link.nextElementSibling.content.cloneNode(true), links, back);
  info.classList.remove('arrived');
  info.hidden = false;
  info.scrollTop = 0;

  // Keep the scrollbar's space, so locking the page doesn't shift it
  root.classList.toggle('gutter', innerWidth > root.clientWidth);
  root.classList.add('zoomed');
  for (const el of document.querySelectorAll('header, main, footer')) el.inert = true;
  wide = true;
  fitCanvas();

  const turn = -TAU / 4 - p.angle - planet.angle, nearest = Math.atan2(Math.sin(turn), Math.cos(turn));
  flight = { t: 0, time: 1.35 + Math.abs(nearest) * .25, from: planet.zoom, to: 1, start: planet.angle, turn: nearest };
  dirty = true;
}

function zoomOut() {
  info.classList.remove('arrived');
  planet.focus = null;
  flight = { t: 0, time: 1.15, from: planet.zoom, to: 0, start: planet.angle, turn: 0 };
  root.classList.remove('zoomed');
  dirty = true;
}

function fly(step) {
  const f = flight;
  f.t = Math.min(1, f.t + step);
  planet.angle = f.start + f.turn * ease(f.t / .8);
  planet.zoom = mix(f.from, f.to, ease(f.to ? (f.t - .12) / .88 : f.t));
  const x = root.clientWidth / 2, y = scrollY + innerHeight / 2;
  sky.style.transformOrigin = `${x}px ${y}px`;
  sky.style.transform = planet.zoom ? `scale(${1 + planet.zoom * .22})` : '';
  if (f.to && f.t > .74 && !info.classList.contains('arrived')) {
    info.classList.add('arrived');
    document.getElementById('info-title').focus({ preventScroll: true });
  }
  if (f.t < 1) return;
  flight = null;
  planet.spin = 0;
  if (f.to) return;
  wide = false;
  info.hidden = true;
  root.classList.remove('gutter');
  for (const el of document.querySelectorAll('header, main, footer')) el.inert = false;
  fitCanvas();
  returnTo?.focus({ preventScroll: true });
  returnTo = null;
  if (matchMedia('(hover: hover)').matches) closing = setTimeout(() => {
    if (!planet.focus && !stage.matches(':hover') && !stage.querySelector(':focus-visible')) select(null);
  }, 900);
}

const sky = document.getElementById('sky');
addEventListener('hashchange', followAddress);
addEventListener('keydown', e => { if (e.key === 'Escape' && planet.focus && !panel.open) leaveProject(); });
info.addEventListener('click', e => { if (e.target === info) leaveProject(); });
info.addEventListener('scroll', () => { dirty = true; });

buildList();
document.getElementById('build').onclick = () =>
  showPanel('How I built this planet', document.getElementById('story').content.cloneNode(true));
for (const id of ['browse', 'build', 'hint']) document.getElementById(id).hidden = false;
panel.addEventListener('click', e => {
  if (e.target !== panel) return;
  const r = panel.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close();
});
core.addEventListener('click', () => { if (planet.selected) showProject(planet.selected); });

for (const p of projects) {
  p.link.setAttribute('aria-haspopup', 'dialog');
  p.link.draggable = false;
  p.link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !planet.dragging && !planet.turning) select(p); });
  p.link.addEventListener('focus', () => { if (p.link.matches(':focus-visible')) select(p); });
  // On touch, the first tap shows the logo and the second opens the project
  p.link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (e.detail && (e.pointerType === 'touch' || matchMedia('(hover: none)').matches) && planet.selected !== p) {
      select(p);
      if (!root.classList.contains('locked')) core.querySelector('.text').scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else showProject(p);
  });
}
core.addEventListener('pointerenter', () => clearTimeout(closing));
stage.addEventListener('pointerleave', e => { if (!panel.open && !planet.focus && !flight && e.pointerType === 'mouse') closing = setTimeout(select, 350, null); });
document.getElementById('projects').addEventListener('focusout', e => { if (!planet.focus && !stage.contains(e.relatedTarget)) select(null); });

// Drag to spin
let grab = null;
const pointerAngle = e => {
  const b = stage.getBoundingClientRect();
  return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2);
};
stage.addEventListener('pointerdown', e => { if (e.button === 0) grab = { x: e.clientX, y: e.clientY, a: pointerAngle(e), t: e.timeStamp, moved: false }; });
addEventListener('pointermove', e => {
  if (!grab) return;
  if (!grab.moved) {
    if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 7) return;
    grab.moved = planet.dragging = true;
    grab.a = pointerAngle(e);
    stage.classList.add('dragging');
    select(null);
  }
  const a = pointerAngle(e), turn = Math.atan2(Math.sin(a - grab.a), Math.cos(a - grab.a));
  planet.angle += turn;
  planet.spin = clamp(mix(planet.spin, turn / Math.max(.008, (e.timeStamp - grab.t) / 1000), .4), -5, 5);
  grab.a = a; grab.t = e.timeStamp;
  dirty = true;
});
let dragged = false;
const release = () => {
  dragged = !!grab?.moved;
  grab = null;
  planet.dragging = false;
  stage.classList.remove('dragging');
  setTimeout(() => { dragged = false; });
};
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
// Letting go of a drag over a link shouldn't open it. A tap on bare ground closes the current project.
stage.addEventListener('click', e => {
  if (dragged) { e.preventDefault(); e.stopPropagation(); } else if (!e.target.closest('a, button')) select(null);
}, true);

// Left and right arrows turn it too: a tap gives it a nudge, holding keeps it turning
const TURNS = { ArrowLeft: -1, ArrowRight: 1 };
addEventListener('keydown', e => {
  const turn = TURNS[e.key];
  if (!turn || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || panel.open || planet.focus || flight || planet.dragging) return;
  e.preventDefault();
  if (planet.selected) select(null);
  if (paused) planet.angle += turn * .15;
  else {
    if (planet.turning !== turn) planet.spin = turn * 1.1;
    planet.turning = turn;
  }
  dirty = true;
});
// Mac browsers skip an arrow's keyup while Command is held, so letting go of Command stops it as well
addEventListener('keyup', e => { if (TURNS[e.key] === planet.turning || e.key === 'Meta') planet.turning = 0; });
addEventListener('blur', () => { planet.turning = 0; });

function setPaused(value) {
  planet.turning = 0;
  paused = value;
  dirty = true;
  motion.classList.toggle('paused', paused);
  motion.querySelector('span').textContent = paused ? 'Play motion' : 'Pause motion';
}
motion.hidden = false;
motion.addEventListener('click', () => setPaused(!paused));
still.addEventListener('change', e => setPaused(e.matches));

document.documentElement.classList.add('live');
// On touch screens the page holds still, so every drag turns the planet. The planet takes the room
// the text leaves. If that would be too little (tiny screens, very large text), the page scrolls as usual.
const touch = matchMedia('(pointer: coarse)');
const sideways = matchMedia('(orientation: landscape) and (max-height: 649px)');
function holdStill() {
  root.classList.toggle('locked', touch.matches);
  if (!touch.matches || !narrow.matches) return;
  const text = document.querySelector('header').offsetHeight + document.querySelector('footer').offsetHeight;
  root.style.setProperty('--text', text + 'px');
  const fits = sideways.matches ? text <= innerHeight : stage.clientWidth >= 190;
  root.classList.toggle('locked', fits);
  if (fits) scrollTo(0, 0);
}
const layout = () => { holdStill(); resizePlanet(); drawSky(); dirty = true; };
let resizing;
const settle = new ResizeObserver(() => { clearTimeout(resizing); resizing = setTimeout(layout, 120); });
// A phone's address bar changes the window without resizing the page
addEventListener('resize', () => { if (wide) { fitCanvas(); dirty = true; } });
settle.observe(document.body);
settle.observe(stage);
for (const el of document.querySelectorAll('header, footer')) settle.observe(el);
layout();
document.fonts.load('700 9px Comfortaa').then(() => { dirty = true; });
setPaused(paused);
requestAnimationFrame(tick);
paintDetail();
followAddress();
