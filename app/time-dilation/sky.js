import { clockRate } from '../../lib/relativity.mjs';

const rad = Math.PI / 180;

// Use the same Hipparcos/Tycho sky as the journey. Store tan(theta/2)
// and the direction on the screen so each speed change is a single pass.
function skyPoints(buffer) {
  const points = [];
  function add(x, y, z, size, tint, opacity) {
    const transverse = Math.hypot(x, y);
    if (!transverse) return;
    points.push({ x: x / transverse, y: y / transverse, tangent: transverse / (1 + z), size, tint, opacity });
  }
  // Aim slightly above the galactic plane and roll the camera.
  function galactic(l, m, n, ...style) {
    const f = l * Math.cos(.33) + n * Math.sin(.33);
    const up = n * Math.cos(.33) - l * Math.sin(.33);
    add(-m * .8 - up * .6, m * .6 - up * .8, f, ...style);
  }
  // Diffuse, illustrative starlight follows the plane. Stable across frames.
  let seed = 193;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 1900; i++) {
    const a = rand() * 2 * Math.PI;
    const b = (rand() + rand() + rand() - 1.5) * .32 + .045 * Math.sin(a * 7);
    galactic(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b),
      14 + rand() ** 2 * 125, i % 4 === 0 ? 2 : 1, .028 * Math.min(1, Math.abs(b) * 20));
  }
  if (buffer) {
    const data = new DataView(buffer);
    for (let i = 0; i + 6 <= data.byteLength; i += 6) {
      const ra = data.getUint16(i, true) * .01 * rad, dec = data.getInt16(i + 2, true) * .01 * rad;
      const mag = data.getInt8(i + 4) / 10, bv = data.getInt8(i + 5);
      const x = Math.cos(ra) * Math.cos(dec), y = Math.sin(ra) * Math.cos(dec), z = Math.sin(dec);
      // Equatorial J2000 to galactic, as in the main scene.
      galactic(-.05487556*x - .87343709*y - .48383502*z,
        .49410943*x - .44482963*y + .74698224*z, -.86766615*x - .19807637*y + .45598378*z,
        1.6 + Math.max(0, 6.5 - mag) ** 2 * .38, bv > 9 ? 2 : bv < 3 ? 1 : 0,
        Math.min(1, .45 + (6.6 - mag) * .16));
    }
  } else {
    for (let i = 0; i < 3700; i++) {
      const z = 2 * rand() - 1, a = rand() * Math.PI * 2, r = Math.sqrt(1-z*z);
      add(r * Math.cos(a), r * Math.sin(a), z, 2 + rand() ** 6 * 9, 0, rand());
    }
  }
  return points;
}

function sprite(color) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 48;
  const context = tile.getContext('2d');
  const g = context.createRadialGradient(24,24,0,24,24,24);
  g.addColorStop(0, '#fff');
  g.addColorStop(.14, color);
  g.addColorStop(.36, color + '64');
  g.addColorStop(1, color + '00');
  context.fillStyle = g;
  context.fillRect(0,0,48,48);
  return tile;
}

export function createSky(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const controller = new AbortController();
  const tiles = ['#e1efff','#94bcff','#ffd596'].map(sprite);
  let points = skyPoints(null), frame = 0, beta = 0, zoom = 1;
  function paint() {
    frame = 0;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(width * dpr), h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(dpr,0,0,dpr,w/2,h/2);
    ctx.clearRect(-width/2,-height/2,width,height);
    ctx.globalCompositeOperation = 'lighter';
    const scale = clockRate(beta) / (1 + beta);
    const radius = width * zoom * .395 * (window.matchMedia("(max-width:760px)").matches ? 1 : .52);
    const adjust = Math.min(1, width / 550);
    for (const p of points) {
      const r = 4/Math.PI * radius * Math.atan(scale * p.tangent);
      const x = p.x * r, y = p.y * r;
      const size = p.size > 13 && p.opacity < .1 ? p.size * adjust * Math.sqrt(scale * zoom) : p.size * (.72 + .28 * adjust);
      if (Math.abs(x) > (width + size)/2 || Math.abs(y) > (height + size)/2) continue;
      // Compress brightness at high density so the star field stays legible.
      ctx.globalAlpha = p.opacity * Math.max(.085, Math.sqrt(scale * zoom));
      ctx.drawImage(tiles[p.tint], x-size/2, y-size/2, size, size);
    }
    ctx.globalAlpha = 1;
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
  const resize = new ResizeObserver(schedule);
  resize.observe(canvas);
  fetch('/stars-mobile.bin', { signal: controller.signal })
    .then(r => { if (!r.ok) throw Error(); return r.arrayBuffer(); })
    .then(data => { if (!controller.signal.aborted) { points = skyPoints(data); schedule(); } })
    .catch(() => {}); // Keep the illustrative sky when the catalogue is unavailable.
  return {
    render(value, magnification) { beta = value; zoom = magnification; schedule(); },
    destroy() { controller.abort(); resize.disconnect(); cancelAnimationFrame(frame); }
  };
}
