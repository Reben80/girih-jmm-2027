/* Tile geometry and the figures of the slides. Mathematical coordinates have y pointing up. */
const TAU = (1 + Math.sqrt(5)) / 2, S36 = Math.sin(Math.PI / 5), STEP = TAU + 2, RHO = TAU * TAU * S36;
const mod = (a, n) => ((a % n) + n) % n;
const dir = k => [Math.cos(Math.PI * k / 5), Math.sin(Math.PI * k / 5)];
const add = (p, q, t = 1) => [p[0] + t * q[0], p[1] + t * q[1]];
const WORDS = [[0, 3, 2, 5, 8, 7], [0, 3, 4, 5, 8, 9]];   // side directions: bowtie, bobbin
const COLORS = { bowtie: 'var(--bow)', bobbin: 'var(--bob)', decagon: 'var(--navy)', link: 'var(--link)', hole: 'var(--hole)' };

/* Tile with its first side at z in direction d. Options 0-2: bowtie, 3-5: bobbin. */
function tile(option, d, z) {
  const kind = option < 3 ? 0 : 1, w = WORDS[kind], r = option % 3, pts = [z];
  for (let i = 0; i < 5; i++) pts.push(add(pts[i], dir(d + w[(i + r) % 6] - w[r])));
  return { kind: kind ? 'bobbin' : 'bowtie', pts };
}
const decagon = c => ({ kind: 'decagon', pts: [...Array(10).keys()].map(k => add(c, dir(k), TAU)) });
/* A ring from its headings: decagons, connectors, the sides of the hole, all pieces in order. */
function ring(h) {
  const centers = [[0, 0]], n = h.length;
  h.forEach(j => centers.push(add(centers.at(-1), dir(j), STEP)));
  if (Math.hypot(...centers.pop()) > 1e-6) throw Error('ring does not close');
  const decagons = centers.map(decagon), links = h.map((j, i) => {
    const t = tile(0, j, [0, 0]);
    return { ...tile(0, j, add(add(centers[i], dir(j), TAU), t.pts[5], -1)), kind: 'link' };
  });
  let z = links[0].pts[4];
  const hole = [], sides = [];
  h.forEach((j, i) => {
    const next = h[(i + 1) % n], g = 3 - (mod(next - j + 5, 10) - 5);
    hole.push(z); z = add(z, dir(j));
    for (let r = 0; r < g; r++) { const to = add(z, dir(j + 1 - r)); hole.push(z); sides.push([(i + 1) % n, z, to]); z = to; }
  });
  return { h, centers, decagons, links, hole, sides };
}
const headings = code => [...code].reduce((j, g, i) => (i ? j.push(mod(j[i - 1] + 3 - g, 10)) : j.push(0), j), []);
const ringOf = code => ring(headings(code));
const H14 = [0, 0, 1, 3, 4, 6, 6, 5, 5, 6, 8, 9, 1, 1];
const fills = (code) => DATA.fills[code.length][code].map(([o, d, x, y]) => tile(o, d, [x, y]));

/* ---- SVG as text ---- */
const f = x => +x.toFixed(3);
const at = a => Object.entries(a).map(([k, v]) => ` ${k}="${v}"`).join('');
const poly = (pts, fill, w = .05, more = {}) => `<polygon points="${pts.map(p => f(p[0]) + ',' + f(-p[1])).join(' ')}" fill="${fill}" stroke="#fff" stroke-width="${w}" stroke-linejoin="round"${at(more)}/>`;
const piece = (t, w, more) => poly(t.pts, COLORS[t.kind], w, more);
const line = (a, b, stroke, w, more = {}) => `<line x1="${f(a[0])}" y1="${f(-a[1])}" x2="${f(b[0])}" y2="${f(-b[1])}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"${at(more)}/>`;
const text = (p, s, size, more = {}) => `<text x="${f(p[0])}" y="${f(-p[1])}" font-size="${size}"${at(more)}>${s}</text>`;
const dot = (p, r, fill, more = {}) => `<circle cx="${f(p[0])}" cy="${f(-p[1])}" r="${r}" fill="${fill}"${at(more)}/>`;
const from = (step, delay = 0) => ({ 'data-from': step, style: `transition-delay:${delay}s` });
const wall = (R, w) => R.links.map(t => piece(t, w)).join('') + R.decagons.map(t => piece(t, w)).join('');
const all = R => [...R.decagons, ...R.links].flatMap(t => t.pts);
function box(pts, pad = .2) {
  const x = pts.map(p => p[0]), y = pts.map(p => p[1]), x0 = Math.min(...x) - pad, y1 = Math.max(...y) + pad;
  return [x0, -y1, Math.max(...x) + pad - x0, y1 - Math.min(...y) + pad];
}
const view = (svg, b) => svg.setAttribute('viewBox', b.map(f).join(' '));
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
let ids = 0;

const FIG = {
  under(svg) {               // the tiling below the pattern of slide 2; same frame as the art
    svg.setAttribute('viewBox', '-12.4 -6.975 24.8 13.95'); svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    svg.style.overflow = 'hidden';
    const id = 'c' + ids++;
    svg.innerHTML = `<clipPath id="${id}"><rect x="0" y="-7" width="13" height="14"/></clipPath><g ${at(from(1))}><g clip-path="url(#${id})">` +
      PATTERN.map(([k, p]) => piece({ kind: ['bowtie', 'bobbin', 'decagon'][k], pts: p }, .07)).join('') + '</g>' + line([0, 7], [0, -7], '#ffffff', .1) + '</g>';
  },
  tiles(svg) {
    const D = decagon([0, 0]), B = tile(3, 0, [3.6, -.95]), T = tile(0, 0, [6.3, -.95]);
    const mark = (t, only) => t.pts.map((p, i) => {
      if (only && !only.includes(i)) return '';
      if (t.kind === 'bowtie' && i % 3 === 2) return i === 2 ? text(mid(t.pts[2], t.pts[5]), '216°', .165, { style: 'font-weight:700' }) : '';
      const n = t.pts.length, a = t.pts[mod(i - 1, n)], b = t.pts[(i + 1) % n];
      const ang = mod(Math.atan2(a[1] - p[1], a[0] - p[0]) - Math.atan2(b[1] - p[1], b[0] - p[0]), 2 * Math.PI), m = Math.atan2(b[1] - p[1], b[0] - p[0]) + ang / 2;
      const deg = Math.round(ang * 180 / Math.PI), [size, r] = { decagon: [.27, .38], bobbin: deg === 72 ? [.2, .46] : [.22, .32], bowtie: [.2, .35] }[t.kind];
      return text(add(p, [Math.cos(m), Math.sin(m)], r), deg + '°', size, { fill: '#fff', style: `font-weight:700;fill:${t.kind === 'bowtie' ? '#0d1140' : '#fff'}` });
    }).join('');
    const name = (x, s, k) => text([x, -2.08], s, .38, { style: 'font-weight:700' });
    svg.innerHTML = piece(D) + piece(B) + piece(T) + mark(D) + mark(B) + mark(T) + name(0, 'decagon') + name(4.1, 'bobbin') + name(6.8, 'bowtie');
    view(svg, [-1.7, -1.7, 9.1, 4.05]);
  },
  joint(svg) {
    const t = tile(0, 0, [-.5, -Math.sin(Math.PI * .4)]), L = { ...t, kind: 'link' }, a = decagon([-STEP / 2, 0]), b = decagon([STEP / 2, 0]);
    svg.innerHTML = piece(L) + `<g class="move l">${piece(a)}${dot([-STEP / 2, 0], .07, '#fff')}</g><g class="move r">${piece(b)}${dot([STEP / 2, 0], .07, '#fff')}</g>` +
      `<g ${at(from(2, .1))}>${line([-STEP / 2, 0], [STEP / 2, 0], '#fff', .05)}<rect x="-.52" y="-.24" width="1.04" height=".48" rx=".1" fill="#fff"/>${text([0, 0], 'τ + 2', .36, { class: 'g' })}</g>`;
    view(svg, [-5.2, -1.72, 10.4, 3.44]);
    return s => { const d = s ? 0 : 1.35; svg.querySelector('.l').style.transform = `translate(${-d}px,0)`; svg.querySelector('.r').style.transform = `translate(${d}px,0)`; };
  },
  chain(svg) {
    const R = ringOf('1213312133'), n = R.h.length;
    svg.innerHTML = `<g ${at(from(2))}>${poly(R.hole, 'var(--bow)', 0, { opacity: .35 })}</g>` +
      R.links.map((t, i) => piece(t, .05, from(i ? 1 : 0, .1 + i * .28))).join('') + R.decagons.map((t, i) => piece(t, .05, from(i > 1 ? 1 : 0, i * .28))).join('') +
      `<g ${at(from(2))}>${text(center(R.hole), 'hole', 1, { style: 'font-weight:700' })}</g>`;
    view(svg, box(all(R)));
  },
  puzzle(svg) {              // the audience fills a small ring; click a side to add a tile, click a tile to change it
    const code = '112112', R = ringOf(code), msg = svg.closest('section').querySelector('[data-msg]');
    const walls = [...R.decagons, ...R.links], n = R.hole.length, key = p => p.map(x => Math.round(x * 100)).join();
    const edges = pts => pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);
    const parts = t => t.kind === 'decagon' ? [t.pts] : t.kind === 'bobbin' ? [t.pts] : halves(t.pts);
    let placed = [], flash = null;
    const open = () => {     // directed sides with empty space on the left
      const all = [...edges(R.hole).map(e => [e, true]), ...placed.flatMap(t => edges(t.pts).map(([a, b]) => [[b, a], false]))];
      const covered = new Set([...placed.flatMap(t => edges(t.pts)), ...edges(R.hole).map(([a, b]) => [b, a])].map(e => e.map(key).join('/')));
      return all.map(a => a[0]).filter(e => !covered.has(e.map(key).join('/')));
    };
    const fits = t => ![...walls, ...placed].some(u => parts(t).some(a => parts(u).some(b => crosses(a, b))));
    const put = ([a, b], first) => {
      const d = Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) * 5 / Math.PI);
      for (let o = first; o < 6; o++) { const t = { ...tile(o, d, a), side: [a, b], option: o }; if (fits(t)) { placed.push(t); return true; } }
      return false;
    };
    const draw = () => {
      const left = open();
      svg.innerHTML = poly(R.hole, COLORS.hole, 0) + wall(R) + placed.map((t, i) => piece(t, .05, { 'data-i': i })).join('') +
        left.map(([a, b]) => line(a, b, 'var(--rust)', .07)).join('') + (flash ? line(...flash, 'var(--rust)', .28) : '');
      msg.textContent = !left.length ? 'Filled!' : flash ? 'No tile fits here.' : '';
      msg.className = 'big ' + (flash ? 'rust' : 'bob');
    };
    svg.addEventListener('click', ev => {
      ev.stopPropagation();  // a click here must not turn the slide
      const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse()), p = [q.x, -q.y], i = ev.target.dataset?.i;
      flash = null;
      if (i !== undefined) { const [t] = placed.splice(+i, 1); put(t.side, t.option + 1); }
      else {
        const far = ([a, b]) => { const u = add(b, a, -1), v = add(p, a, -1), s = Math.max(0, Math.min(1, u[0] * v[0] + u[1] * v[1])); return Math.hypot(v[0] - s * u[0], v[1] - s * u[1]); };
        const e = open().sort((x, y) => far(x) - far(y))[0];
        if (e && far(e) < 1.2 && !put(e, 0)) flash = e;
      }
      draw();
    });
    view(svg, box(all(R)));
    return s => { flash = null; placed = s ? fills(code).map(t => ({ ...t, side: [t.pts[0], t.pts[1]], option: t.kind === 'bowtie' ? 0 : 3 })) : []; draw(); };
  },
  fill(svg) {
    const R = ringOf('1213312133'), T = byAngle(fills('1213312133'));
    svg.innerHTML = poly(R.hole, COLORS.hole, 0) + wall(R) + T.map((t, i) => piece(t, .05, from(1, i * .09))).join('');
    view(svg, box(all(R)));
  },
  ok(svg) { const R = ringOf('12131213'); svg.innerHTML = poly(R.hole, COLORS.hole, 0) + wall(R); view(svg, box(all(R), .4)); },
  overlap(svg) {
    const R = ringOf('1112511125'), id = 'c' + ids++;
    let s = wall(R).replaceAll('fill="var(--navy)"', 'fill="var(--navy)" fill-opacity=".85"');
    R.decagons.forEach((a, i) => R.decagons.forEach((b, k) => {
      if (k <= i || Math.hypot(...add(R.centers[i], R.centers[k], -1)) > 2 * RHO) return;
      s += `<clipPath id="${id + i + k}">${poly(a.pts, '#000', 0)}</clipPath>${poly(b.pts, 'var(--rust)', 0, { 'clip-path': `url(#${id + i + k})` })}`;
    }));
    svg.innerHTML = s; view(svg, box(all(R), .4));
  },
  crowd(svg) {               // two connectors next to each other on one decagon (gap 0)
    const D = decagon([0, 0]), link = j => { const t = tile(0, j, [0, 0]); return { ...tile(0, j, add(dir(j), t.pts[5], -1).map((v, i) => v + (TAU - 1) * dir(j)[i])), kind: 'link' }; };
    const a = link(1), b = link(3), p = add([0, 0], dir(2), TAU);
    const e = [1, 3].map(j => decagon([STEP * dir(j)[0], STEP * dir(j)[1]]));
    svg.innerHTML = piece(a) + piece(b) + piece(D) + e.map(t => piece(t)).join('') + `<circle cx="${f(p[0])}" cy="${f(-p[1])}" r=".42" fill="none" stroke="var(--rust)" stroke-width=".13"/>` + dot(p, .1, 'var(--rust)');
    view(svg, box([D, ...e].flatMap(t => t.pts), .5));
  },
  code(svg) {
    const R = ringOf('12131213');
    svg.innerHTML = poly(R.hole, COLORS.hole, 0) + wall(R) + R.sides.map(([, a, b]) => line(a, b, 'var(--rust)', .17)).join('') +
      R.centers.map((c, i) => text(c, '12131213'[i], 1.25, { style: 'fill:#fff;font-weight:700' })).join('');
    view(svg, box(all(R)));
  },
  areas(svg) {
    const T = tile(0, 0, [-.5, -.95]), B = tile(3, 0, [2.6, -.95]), R = ringOf('11111'), c = center(R.hole), move = p => [p[0] - c[0] + 9.4, p[1] - c[1]];
    const m = t => ({ ...t, pts: t.pts.map(move) }), k = .62, sc = p => [9.4 + (p[0] - 9.4) * k, p[1] * k], q = t => ({ ...t, pts: t.pts.map(move).map(sc) });
    const lab = (x, s) => text([x, -1.75], s, .42);
    svg.innerHTML = piece(T) + piece(B) + `<text x="0" y="1.75" font-size=".42">area 1</text><text x="3.1" y="1.75" font-size=".42">area <tspan style="font-family:Garamond;font-style:italic">τ</tspan></text>` +
      `<g ${at(from(1))}>` + R.links.map(t => piece(q(t), .035)).join('') + R.decagons.map(t => piece(q(t), .035)).join('') + byAngle(fills('11111')).map(t => piece(q(t), .035)).join('') + '</g>';
    view(svg, [-1.6, -2.55, 14.2, 4.6]);
  },
  recipe(svg) {              // all pairs (bowties, bobbins); the line of area 1 + 3 tau meets only one of them
    const A = 1 + 3 * TAU, X = a => a * 1.35, P = (a, b) => [X(a), b * 1.35]; let s = '';
    for (let a = 0; a <= 6; a++) s += line(P(a, 0), P(a, 4), 'var(--pale)', .035) + text([X(a), -.42], a, .38);
    for (let b = 0; b <= 4; b++) s += line(P(0, b), P(6, b), 'var(--pale)', .035) + text([-.42, b * 1.35], b, .38);
    for (let a = 0; a <= 6; a++) for (let b = 0; b <= 4; b++) s += dot(P(a, b), .1, 'var(--navy)');
    s += text([X(3), -1.02], 'bowties', .42, { style: 'font-weight:700;fill:#96660a' }) + `<g transform="translate(-1.02 ${f(-2 * 1.35)}) rotate(-90)">${text([0, 0], 'bobbins', .42, { style: 'font-weight:700;fill:#11706e' })}</g>`;
    s += `<g ${at(from(1))}>${line(P(A, 0), P(0, A / TAU), 'var(--rust)', .07)}</g><g ${at(from(2))}>${dot(P(1, 3), .24, 'var(--rust)', { stroke: '#fff', 'stroke-width': .06 })}${text([X(1) + .95, 3 * 1.35 + .56], '1 + 3τ', .5, { class: 'g', style: 'fill:var(--rust);font-weight:600' })}</g>`;
    svg.innerHTML = s; view(svg, [-1.45, -5.75, 9.9, 7.15]);
  },
  lace(svg) {
    const y = i => -i * 1.05, row = i => text([0, y(i)], `x<tspan dy=".14" font-size=".3">${i + 1}</tspan>`, .5, { class: 'g' }) + text([2.4, y(i)], `y<tspan dy=".14" font-size=".3">${i + 1}</tspan>`, .5, { class: 'g' });
    let s = ''; for (let i = 0; i < 3; i++) { s += row(i); if (i < 2) s += line([.42, y(i) - .12], [1.98, y(i + 1) + .12], '#11706e', .06) + line([1.98, y(i) - .12], [.42, y(i + 1) + .12], 'var(--rust)', .06); }
    svg.innerHTML = s; view(svg, [-.4, -.45, 3.2, 3.1]);
  },
  shoelace(svg) {            // each side of the hole makes a triangle with O; a red one would count as minus
    const code = '1213312133', R = ringOf(code), O = center(R.hole), n = R.hole.length, unit = (2 * TAU - 1) * S36, out = svg.closest('section').querySelector('[data-area]');
    const tri = R.hole.map((p, i) => { const q = R.hole[(i + 1) % n], u = add(p, O, -1), v = add(q, O, -1); return { pts: [O, p, q], area: (u[0] * v[1] - u[1] * v[0]) / 2 / unit }; });
    svg.innerHTML = poly(R.hole, COLORS.hole, 0) + wall(R) + '<g class="t"></g>' + `<g ${at(from(2))}>${byAngle(fills(code)).map(t => piece(t, .05)).join('')}</g>` +
      `<g data-until="1">${R.hole.map(p => dot(p, .13, '#fff', { stroke: 'var(--ink)', 'stroke-width': .06 })).join('')}${dot(O, .2, 'var(--ink)')}${text(add(O, [.55, .1]), 'O', .8, { class: 'g' })}</g>`;
    view(svg, box(all(R)));
    const g = svg.querySelector('.t'); let timer;
    const upTo = k => { g.innerHTML = tri.slice(0, k).map((t, i) => poly(t.pts, t.area < 0 ? 'var(--rust)' : 'var(--bow)', .04, { opacity: t.area < 0 ? .8 : i % 2 ? .6 : .9 })).join(''); out.textContent = tri.slice(0, k).reduce((a, t) => a + t.area, 0).toFixed(2); };
    return (s, anim) => {
      clearInterval(timer); upTo(s ? n : 0);
      if (s === 1 && anim) { let k = 0; upTo(0); timer = setInterval(() => { upTo(++k); if (k >= n) clearInterval(timer); }, 160); }
    };
  },
  wall(svg) { return ringGrid(svg, [5, 6, 7, 8, 9, 10, 11].flatMap(n => Object.keys(DATA.fills[n])), 1800, 876, false); },
  size(svg) { return ringGrid(svg, Object.keys(DATA.fills[svg.dataset.n]), 1230, 980, true); },
  r14(svg) { const R = ring(H14); svg.innerHTML = poly(R.hole, COLORS.hole, 0) + wall(R); view(svg, box(all(R))); },
  heap(svg) {
    let s = '';
    for (let i = 0; i < 12; i++) s += piece(tile(0, 0, [(i % 6) * 1.35, -Math.floor(i / 6) * 2.15]), .05);
    for (let i = 0; i < 17; i++) s += piece(tile(3, 0, [(i % 6) * 1.9 - .95 * 1.55 + (i > 11 ? .95 : 0), -5 - Math.floor(i / 6) * 2.15]), .05);
    svg.innerHTML = s; view(svg, [-2.45, -2.05, 12.2, 11.5]); svg.setAttribute('preserveAspectRatio', 'xMinYMid meet');
  },
  zoom(svg) {
    const R = ring(H14), top = RHO, A = [-.5, top], B = [.5, top];
    svg.innerHTML = poly(R.hole, COLORS.hole, 0) + wall(R, .02) +
      `<g ${at(from(1, .9))}>${line(A, B, 'var(--rust)', .025)}${text([-.41, top - .08], 'A', .12, { class: 'g', style: 'fill:#fff' })}${text([.41, top - .08], 'B', .12, { class: 'g', style: 'fill:#fff' })}` +
      `${text([0, top - .26], 'lower decagon', .1, { style: 'fill:#fff' })}${text([.264, top + .55], 'upper decagon', .1, { style: 'fill:#fff' })}</g>`;
    const b = box(all(R)), a = 1700 / 700, W = b[3] * a, v0 = [b[0] + b[2] / 2 - W / 2, b[1], W, b[3]], v1 = [.13 - 1.55, -top - .75, 3.1, 3.1 / a];
    let now = null, raf;
    return (s, anim) => {
      const to = s ? v1 : v0; cancelAnimationFrame(raf);
      if (!anim || !now) { now = to; return view5(svg, to); }
      const fr = now, t0 = performance.now();
      const go = t => { let u = Math.min(1, (t - t0) / 1500); u = u * u * (3 - 2 * u);
        const w = fr[2] * (to[2] / fr[2]) ** u, q = Math.abs(to[2] - fr[2]) < 1e-9 ? u : (w - fr[2]) / (to[2] - fr[2]);
        now = fr.map((x, i) => x + (to[i] - x) * q); view5(svg, now); if (u < 1) raf = requestAnimationFrame(go); };
      raf = requestAnimationFrame(go);
    };
  },
  why(svg) {
    const a = S36 / TAU, dx = (7 - 4 * TAU) / 2, low = decagon([0, -RHO]), up = decagon([dx, a + RHO]), t = tile(3, 0, [-.5, 0]), Q = [0, a], id = 'c' + ids++;
    const lean = a / Math.tan(Math.PI * .4);
    svg.innerHTML = `<clipPath id="${id}">${poly(up.pts, '#000', 0)}</clipPath>` + piece(low, .015) + piece(up, .015) +
      `<g ${at(from(3))}>${poly(t.pts, 'var(--bob)', .012, {})}${poly(t.pts, 'var(--rust)', 0, { opacity: .9, 'clip-path': `url(#${id})` })}</g>` +
      `<g ${at(from(2))}>${poly([[-.5, 0], [.5, 0], [.5 - lean, a], [-.5 + lean, a]], 'var(--bow)', 0, {})}</g>` +
      line([-.5, 0], [.5, 0], 'var(--rust)', .022) + text([-.43, -.09], 'A', .11, { class: 'g', style: 'fill:#fff' }) + text([.43, -.09], 'B', .11, { class: 'g', style: 'fill:#fff' }) +
      `<g ${at(from(1))}>${line([0, 0], Q, 'var(--ink)', .009, { 'stroke-dasharray': '.03 .03' })}${dot(Q, .034, '#fff', { stroke: 'var(--rust)', 'stroke-width': .02 })}${text([.09, a + .09], 'Q', .13, { class: 'g', style: 'fill:#fff' })}</g>` +
      `<g>${line([.93, 0], [.93, a], 'var(--ink)', .008)}${line([.9, 0], [.96, 0], 'var(--ink)', .008)}${line([.9, a], [.96, a], 'var(--ink)', .008)}${text([1.09, a / 2], '0.363', .085)}</g>`;
    svg.style.overflow = 'hidden'; view(svg, [-1.2, -1.28, 2.4, 2.4 * 790 / 1010]);
  },
  family(svg) {
    const E = [5, 5, 6, 8, 9, 1, 1], O = [5, 5, 5, 7, 9, 9, 1, 1], w = [23, 26, 29, 33]; let x = 0, s = '';
    for (let k = 0; k < 4; k++) {
      [E, O].forEach((tail, r) => {
        const R = ring([0, 0, ...Array(k + 1).fill(1), 3, 4, ...Array(k + 2).fill(6), ...tail]);
        const turn = p => { const c = Math.cos(-Math.PI / 5), q = Math.sin(-Math.PI / 5); return [p[0] * c - p[1] * q, p[0] * q + p[1] * c]; };
        const all2 = all(R).map(turn), b = box(all2, 0), ox = x + w[k] / 2 - (b[0] + b[2] / 2), oy = r * 16.4 - (b[1] + b[3] / 2), n = R.h.length;
        const p = t => ({ ...t, pts: t.pts.map(turn) }), A = turn([-.5, RHO]), B = turn([.5, RHO]);
        s += `<g transform="translate(${f(ox)} ${f(oy)})"${at(from(k))}>${poly(R.hole.map(turn), COLORS.hole, 0)}${R.links.map(t => piece(p(t), .06)).join('')}${R.decagons.map(t => piece(p(t), .06)).join('')}` +
          `<circle cx="${f(turn([.13, RHO + .18])[0])}" cy="${f(-turn([.13, RHO + .18])[1])}" r="1.1" fill="none" stroke="var(--rust)" stroke-width=".32"/></g>` +
          `<text x="${f(x + w[k] - 6)}" y="${f(r * 16.4 - 5.4)}" font-size="2.7" style="font-weight:700"${at({ 'data-from': k })}>${n}</text>`;
      });
      x += w[k];
    }
    svg.innerHTML = s; view(svg, [0, -8.4, x, 33]);
  },
  search(svg) {
    const R = ringOf('121243121243'), tr = DATA.trace, sec = svg.closest('section'), cnt = sec.querySelector('[data-count]'), ver = sec.querySelector('[data-verdict]');
    svg.innerHTML = poly(R.hole, COLORS.hole, 0) + wall(R) + '<g class="t"></g>'; view(svg, box(all(R)));
    const g = svg.querySelector('.t'), total = tr.filter(Boolean).length; let timer;
    const done = () => { g.innerHTML = ''; cnt.textContent = total; ver.style.visibility = 'visible'; };
    return (s, anim) => {
      clearInterval(timer); g.innerHTML = ''; ver.style.visibility = 'hidden'; cnt.textContent = 0;
      if (!s) return;
      if (!anim) return done();
      const stack = []; let i = 0, c = 0;
      timer = setInterval(() => {
        if (i >= tr.length) { clearInterval(timer); return done(); }
        const e = tr[i++];
        if (e) { stack.push(e); cnt.textContent = ++c; g.insertAdjacentHTML('beforeend', piece(tile(e[0], e[1], [e[2], e[3]]), .05)); }
        else { stack.pop(); g.lastChild.remove(); while (i < tr.length && !tr[i]) { i++; g.lastChild.remove(); } }
      }, 30);
    };
  },
  line(svg) {
    const X = n => (n - 4.5) * 106, y = 170; let s = '';
    for (let n = 5; n <= 20; n++) {
      const bad = n >= 12; s += `<circle cx="${X(n)}" cy="${y}" r="40" fill="${bad ? 'var(--rust)' : 'var(--bob)'}"/><text x="${X(n)}" y="${y + 1}" font-size="40" style="fill:#fff;font-weight:700">${n}</text>`;
    }
    const br = (a, b, t1, t2, up) => { const x0 = X(a) - 40, x1 = X(b) + 40, yy = y + 78; return `<path d="M${x0} ${yy}v16H${x1}v-16" fill="none" stroke="var(--ink)" stroke-width="4"/><text x="${(x0 + x1) / 2}" y="${yy + 60}" font-size="40" style="font-weight:700">${t1}</text><text x="${(x0 + x1) / 2}" y="${yy + 108}" font-size="36" style="fill:var(--soft)">${t2}</text>`; };
    s += `<text x="${X(8)}" y="70" font-size="42" style="fill:#11706e;font-weight:700">every ring can be filled</text><text x="${X(16)}" y="70" font-size="42" style="fill:var(--rust);font-weight:700">some ring cannot be filled</text>`;
    s += br(5, 13, 'Computer search', 'all rings checked') + br(14, 20, 'Proof by hand', 'one ring for each size, no end');
    s += `<text x="${X(20.75)}" y="${y - 6}" font-size="60" style="fill:var(--rust);font-weight:700">…</text>`;
    svg.innerHTML = s; svg.setAttribute('viewBox', '0 0 1760 440');
  },
  plainring(svg) {
    const g = '2222222222', R = ringOf(g); svg.innerHTML = wall(R, .06) + fills(g).map(t => piece(t, .06)).join('');
    view(svg, box(all(R), .12));
  },
  openring(svg) { const R = ringOf('121243121243'); svg.innerHTML = poly(R.hole, COLORS.hole, 0) + wall(R) + text(center(R.hole), '?', 3.4, { style: 'font-family:Garamond;fill:var(--rust);font-weight:600' }); view(svg, box(all(R))); },
};
/* A bowtie as two convex halves, whatever corner its list starts with. */
function halves(p) {
  const cross = i => { const a = add(p[i], p[mod(i - 1, 6)], -1), b = add(p[(i + 1) % 6], p[i], -1); return a[0] * b[1] - a[1] * b[0]; };
  const k = [0, 1, 2].find(i => cross(i) < 0), at = i => p[(k + i) % 6];
  return [[at(0), at(1), at(2), at(3)], [at(3), at(4), at(5), at(0)]];
}
/* Do two convex polygons (counterclockwise) share interior points? */
function crosses(P, Q) {
  const apart = (A, B) => A.some((a, i) => { const e = add(A[(i + 1) % A.length], a, -1); return B.every(b => e[0] * (b[1] - a[1]) - e[1] * (b[0] - a[0]) < 1e-6); });
  return !apart(P, Q) && !apart(Q, P);
}
/* Rings in a grid. They appear empty and fill by themselves a moment later. */
function ringGrid(svg, codes, W, H, same) {
  const rings = codes.map(g => [g, ringOf(g)]).map(([g, R]) => [g, R, box(all(R), .25)]), N = rings.length;
  const bw = Math.max(...rings.map(r => r[2][2])), bh = Math.max(...rings.map(r => r[2][3]));
  let best = [0];
  for (let c = 1; c <= N; c++) { const rows = Math.ceil(N / c), k = Math.min(W / c / bw, H / rows / bh); if (k > best[0]) best = [k, c, rows]; }
  const [, cols, rows] = same ? best : [0, 18, 7], w = W / cols, h = H / rows, line = N < 9 ? .06 : .1;
  const pl = (t, c) => poly(t.pts, c, line).replace('#fff', '#0d1140');
  svg.innerHTML = rings.map(([g, R, b], i) => {
    const k = same ? best[0] * .97 : Math.min(w * .94 / b[2], h * .95 / b[3]), row = Math.floor(i / cols), shift = row === rows - 1 ? (rows * cols - N) * w / 2 : 0;
    const x = (i % cols + .5) * w + shift - k * (b[0] + b[2] / 2), y = (row + .5) * h - k * (b[1] + b[3] / 2), T = byAngle(fills(g));
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${k.toFixed(4)})">${R.links.map(t => pl(t, '#5560a8')).join('')}${R.decagons.map(t => pl(t, '#a3b0ea')).join('')}` +
      (N < 9 ? T.map((t, n) => `<g class="late" style="transition-delay:${f(n * .8 / T.length)}s">${pl(t, COLORS[t.kind])}</g>`).join('') : `<g class="late" style="transition-delay:${f(i * .9 / N)}s">${T.map(t => pl(t, COLORS[t.kind])).join('')}</g>`) + '</g>';
  }).join('');
  view(svg, [0, 0, W, H]);
  const set = on => svg.classList.toggle('filled', on);
  let timer;
  return (k, anim, entering) => { clearTimeout(timer); if (!entering) return set(true); set(false); timer = setTimeout(() => set(true), 700); };
}
const view5 = (svg, b) => svg.setAttribute('viewBox', b.map(x => x.toFixed(5)).join(' '));
function center(pts) { const b = box(pts, 0); return [b[0] + b[2] / 2, -b[1] - b[3] / 2]; }
function byAngle(T) {
  const c = center(T.flatMap(t => t.pts)), k = t => { const m = center(t.pts), v = add(m, c, -1); return -Math.round(Math.hypot(...v)) * 10 + Math.atan2(v[1], v[0]); };
  return [...T].sort((a, b) => k(a) - k(b));
}
/* Figures made of several panels. */
const EACH = {
  history(el) {
    const field = (x, y, w, n) => `<svg x="${x}" y="${y}" width="${w}" height="${w * .5625}" viewBox="0 0 2480 1395"><use href="#art-${n}"/></svg>`;
    const patch = inside => { const id = 'c' + ids++; return `<clipPath id="${id}"><circle cx="120" cy="135" r="112"/></clipPath><g clip-path="url(#${id})">${inside}</g>`; };
    const about = (w, n) => field(120 - w / 2, 135 - w * .5625 / 2, w, n);          // centered on the middle star
    const tower = patch(`<rect width="240" height="270" fill="#1e2a78"/><g style="color:#fff">${about(640, 'lines')}</g>`);
    const shrine = patch(`<rect width="240" height="270" fill="#12a5a0"/><g style="color:#d9fffb">${about(330, 'lines')}</g><g style="color:#0d1140">${about(1240, 'lines')}</g><g style="color:#ffae35">${about(1240, 'thin')}</g>`);
    const scroll = patch(`<rect width="240" height="270" fill="#fff"/><g style="color:#d92d4c">${about(800, 'tiles')}</g><g style="color:#0d1140">${about(800, 'thin')}</g>`) + '<circle cx="120" cy="135" r="111" fill="none" stroke="#0d1140" stroke-width="2"/>';
    const penrose = () => {  // Robinson triangles, cut four times
      let T = [...Array(10).keys()].map(i => { let b = dir(i - .5), c = dir(i + .5); if (i % 2) [b, c] = [c, b]; return [0, [0, 0], b, c]; });
      const q = (a, b) => add(a, add(b, a, -1), 1 / TAU);
      for (let k = 0; k < 4; k++) T = T.flatMap(([t, a, b, c]) => { if (!t) { const p = q(a, b); return [[0, c, p, b], [1, p, c, a]]; } const u = q(b, a), v = q(b, c); return [[1, v, c, a], [1, u, v, b], [0, v, u, a]]; });
      return `<g transform="translate(120 135) scale(112)">${T.map(([t, a, b, c]) => { const l = t ? 'var(--bow)' : 'var(--navy)', g = p => f(p[0]) + ' ' + f(-p[1]); return `<path d="M${g(a)}L${g(b)}L${g(c)}Z" fill="${l}" stroke="${l}" stroke-width=".006"/><path d="M${g(c)}L${g(a)}L${g(b)}" fill="none" stroke="#fff" stroke-width=".014" stroke-linejoin="round"/>`; }).join('')}</g>`;
    };
    const walk = (dirs, z) => dirs.slice(0, -1).reduce((p, d) => [...p, add(p.at(-1), dir(d))], [z]);
    const five = `<g transform="translate(120 135) scale(37)">${piece(decagon([-1.3, 1.25]), .05)}${poly(walk([0, 2, 4, 6, 8], [1.05, .75]), '#5ac8fa', .05)}${piece(tile(3, 0, [-2.2, -2.55]), .05)}${poly(walk([0, 2, 5, 7], [-.15, -2.15]), '#d92d4c', .05)}${piece(tile(0, 0, [1.75, -2.55]), .05)}</g>`;
    const R = ringOf('11111'), b = box(all(R), .1), k = 232 / Math.max(b[2], b[3]);
    const dewar = `<g transform="translate(${f(120 - k * (b[0] + b[2] / 2))} ${f(135 - k * (b[1] + b[3] / 2))}) scale(${f(k)})">${wall(R, .07)}${fills('11111').map(t => piece(t, .07)).join('')}</g>`;
    el.innerHTML = [[0, tower, '1197', 'Maragha, Iran', 'A ten-sided tomb tower, covered with pentagons and decagons.'],
      [0, shrine, '1453', 'Isfahan, Iran', 'The Darb-i Imam shrine puts a small pattern inside a large one.'],
      [0, scroll, 'about 1500', 'Topkapi Scroll', 'A pattern book for builders: 114 patterns on 29.5 meters.'],
      [1, penrose(), '1970s', 'Roger Penrose', 'Two tiles cover the plane, but the pattern never repeats.'],
      [2, five, '2007', 'Lu and Steinhardt', 'Five girih tiles can build many of the old patterns.'],
      [2, dewar, '2009', 'Robert Dewar', 'Brings the tiles to the classroom and asks about rings.']]
      .map(([s, pic, year, who, t]) => `<div class="stop" data-from="${s}"><svg viewBox="0 0 240 270" style="height:310px;overflow:visible">${pic}</svg><b>${year}</b><p><strong>${who}</strong><br>${t}</p></div>`).join('');
  },
  corners(el) {              // a corner in the middle of a flat side: 180 degrees can never be made
    const P = [0, 0], low = decagon([0, -RHO]), at36 = (k, r) => [r * Math.cos(k * Math.PI / 5), r * Math.sin(k * Math.PI / 5)];
    const gap = poly([P, at36(4, .8), at36(4.5, .8), at36(5, .8)], 'var(--rust)', 0), deg = (k, r, s, fill) => text(at36(k, r), s, .2, { style: `font-weight:700;fill:${fill}` });
    const red = deg(4.5, 1.05, '36°', 'var(--rust)'), id = 'c' + ids++, big = tile(2, 0, P);
    [[piece(tile(0, 0, P), .025) + piece(tile(4, 2, P), .025) + gap + deg(1, .42, '72°', '#0d1140') + deg(3, .42, '72°', '#fff') + red, '72° + 72° leaves a gap'],
     [piece(tile(3, 0, P), .025) + gap + deg(2, .4, '144°', '#fff') + red, '144° leaves a gap'],
     [piece(big, .025) + `<clipPath id="${id}">${poly(low.pts, '#000', 0)}</clipPath>` + poly(big.pts, 'var(--rust)', 0, { 'clip-path': `url(#${id})` }) + deg(.65, .46, '216°', '#0d1140'), '216° is too big']].forEach(([s, cap], i) =>
      el.insertAdjacentHTML('beforeend', `<div data-from="${i}"><svg viewBox="-1.75 -1.75 3.5 2.45" style="overflow:hidden;height:380px;border-radius:10px;background:var(--hole)">${piece(low, .025)}${s}${dot(P, .055, '#fff', { stroke: 'var(--ink)', 'stroke-width': .025 })}</svg><p class="cap"><b>${cap}</b></p></div>`));
  },
  six(el) {
    const a = S36 / TAU, dx = (7 - 4 * TAU) / 2, low = decagon([0, -RHO]), up = decagon([dx, a + RHO]);
    for (let o = 0; o < 6; o++) {
      const id = 'c' + ids++, t = tile(o, 0, [-.5, 0]);
      el.insertAdjacentHTML('beforeend', `<div data-from="${o + 1}"><svg viewBox="-1.75 -1.98 3.5 2.33" style="overflow:hidden;height:340px;border-radius:10px;background:var(--hole)">
        <clipPath id="${id}">${poly(up.pts, '#000', 0)}</clipPath>${piece(low, .02)}${piece(up, .02)}${piece(t, .02)}
        ${poly(t.pts, 'var(--rust)', .02, { 'clip-path': `url(#${id})` })}${line([-.5, 0], [.5, 0], '#fff', .035)}
        ${text([-.39, -.13], 'A', .23, { class: 'g', style: 'fill:#fff' })}${text([.39, -.13], 'B', .23, { class: 'g', style: 'fill:#fff' })}</svg>
        <p style="margin-top:2px;font-size:38px">${o < 3 ? 'Bowtie' : 'Bobbin'} ${o % 3 + 1} does not fit</p></div>`);
    }
  },
  three(el) {
    [['121243121243', 11, 16], ['121252122143', 10, 18], ['122125122125', 9, 20]].forEach(([g, u, v]) => {
      const R = ringOf(g);
      el.insertAdjacentHTML('beforeend', `<div><svg viewBox="${box(all(R), .1).map(f).join(' ')}" style="height:500px">${poly(R.hole, COLORS.hole, 0)}${wall(R, .06)}</svg><p class="cap">needs ${u} bowties and ${v} bobbins</p></div>`);
    });
  },
};
