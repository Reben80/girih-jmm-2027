/* The slide engine: steps, keys, fitting to the screen, notes window, printing. */
const stage = document.getElementById('stage'), slides = [...stage.querySelectorAll('section')], printing = /[?&]print/.test(location.search);
const handlers = slides.map(() => []);
let cur = -1, step = 0, notes = null, t0 = null, typed = '';

for (const el of document.querySelectorAll('[data-art]')) {
  const sym = document.getElementById('art-' + el.dataset.art);
  el.setAttribute('viewBox', sym.getAttribute('viewBox'));
  el.innerHTML = `<use href="#art-${el.dataset.art}"/>`;
}
/* The gallery: one large design at each step, then all of them together. */
for (const el of document.querySelectorAll('[data-gallery]')) {
  const works = [['r11111', 'Ember', 5], ['r12221222', 'Lagoon', 8], ['r1313131313', 'Rose garden', 10], ['r114115114115', 'Pinwheel', 12], ['r121333121333', 'Glacier', 12], ['r132223132223', 'Meadow', 12]];
  const W = 1190, H = 900, k0 = .41;
  el.innerHTML = works.map(([id, name, n], i) => {
    const x = 60 + (i % 3) * 600 + (600 - W * k0) / 2, y = 40 + Math.floor(i / 3) * 440, v = document.getElementById('art-' + id).getAttribute('viewBox');
    return `<div class="box work" style="left:60px;top:90px;width:${W}px;height:${H}px" data-small="translate(${x - 60}px,${y - 90}px) scale(${k0})"><svg viewBox="${v}"><use href="#art-${id}"/></svg></div>
      <div class="box label"><p>${name}</p><p style="margin-bottom:26px">${n} decagons, made from the list</p><p class="code">${id.slice(1).match(n > 10 ? /.{6}/g : /.+/g).map(s => s.split('').join('&thinsp;')).join('<br>')}</p></div><p class="box name" style="left:${60 + (i % 3) * 600}px;top:${y + H * k0 + 6}px">${name}</p>`;
  }).join('');
  const all = q => [...el.querySelectorAll(q)], pics = all('.work'), labels = all('.label');
  handlers[slides.indexOf(el.closest('section'))].push(k => {
    const end = k >= works.length;
    el.classList.toggle('together', end);
    pics.forEach((e, i) => { e.style.transform = end ? e.dataset.small : ''; e.classList.toggle('shown', end || i === k); });
    labels.forEach((e, i) => e.classList.toggle('shown', i === k));
  });
}
for (const el of document.querySelectorAll('[data-fig-each]')) EACH[el.dataset.figEach](el);
for (const el of document.querySelectorAll('[data-fig]')) {
  const h = FIG[el.dataset.fig](el);
  if (h) handlers[slides.indexOf(el.closest('section'))].push(h);
}
slides.forEach((s, i) => s.insertAdjacentHTML('beforeend', `<div class="no">${i + 1}</div>`));

const steps = i => +(slides[i].dataset.steps || 0);
function apply(i, k, anim, entering) {
  for (const e of slides[i].querySelectorAll('[data-from]')) e.classList.toggle('in', +e.dataset.from <= k);
  for (const e of slides[i].querySelectorAll('[data-until]')) e.classList.toggle('out', k > +e.dataset.until);
  handlers[i].forEach(h => h(k, anim, entering));
}
function show(i, k, anim, back) {
  i = Math.max(0, Math.min(slides.length - 1, i));
  if (cur >= 0 && i !== cur) slides[cur].classList.remove('on');
  const entering = i !== cur && !back;
  cur = i; step = Math.max(0, Math.min(steps(i), k));
  slides[i].classList.add('on'); apply(i, step, anim, entering);
  try { history.replaceState(null, '', '#' + (i + 1)); } catch { /* not allowed for some local files */ }
  updateNotes();
}
const next = () => { t0 ??= Date.now(); step < steps(cur) ? show(cur, step + 1, true) : cur < slides.length - 1 && show(cur + 1, 0); };
const back = () => step > 0 ? show(cur, step - 1, false) : cur > 0 && show(cur - 1, steps(cur - 1), false, true);

function key(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (/^\d$/.test(k)) { typed += k; return; }
  if (k === 'Enter' && typed) { show(+typed - 1, 0); typed = ''; e.preventDefault(); return; }
  typed = '';
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) next();
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) back();
  else if (k === 'Home') show(0, 0);
  else if (k === 'End') show(slides.length - 1, 0);
  else if (k === 'f' || k === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  else if (k === 'n' || k === 'N') openNotes();
  else return;
  e.preventDefault();
}
function openNotes() {
  notes = window.open('', 'girih-notes', 'width=900,height=700');
  if (!notes) return;
  notes.document.title = 'Speaker notes';
  notes.document.body.innerHTML = `<style>body{margin:0;padding:28px 34px;font:26px/1.45 "Segoe UI",system-ui,sans-serif;color:#0d1140;background:#f8f9fe}header{display:flex;justify-content:space-between;font-size:22px;color:#4e557f;border-bottom:2px solid #d3d9f0;padding-bottom:12px}h1{font-size:32px;margin:22px 0 14px}p{margin:0 0 .6em;white-space:pre-line}footer{margin-top:26px;color:#4e557f;font-size:22px}</style><header><span id="a"></span><span id="b"></span></header><h1 id="h"></h1><p id="t"></p><footer id="x"></footer>`;
  notes.onkeydown = key; updateNotes(); notes.focus();
}
const minutes = s => { const [m, x] = (s.dataset.min || '0:0').split(':'); return +m * 60 + +x; };
const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const titleOf = i => slides[i]?.querySelector('h1,h2,p')?.textContent.trim() ?? 'end';
function updateNotes() {
  if (!notes || notes.closed) return;
  const q = id => notes.document.getElementById(id);
  q('a').textContent = `Slide ${cur + 1} of ${slides.length}` + (steps(cur) ? `, step ${step} of ${steps(cur)}` : '');
  q('h').textContent = titleOf(cur); q('t').textContent = slides[cur].querySelector('aside').textContent.trim();
  q('x').textContent = 'Next slide: ' + titleOf(cur + 1); tick();
}
function tick() {
  if (!notes || notes.closed) return;
  const plan = slides.slice(0, cur + 1).reduce((a, s) => a + minutes(s), 0);
  notes.document.getElementById('b').textContent = `Time ${t0 ? clock((Date.now() - t0) / 1000) : '0:00'}. Leave this slide by ${clock(plan)}`;
}
setInterval(tick, 1000);

if (printing) { document.documentElement.classList.add('print'); slides.forEach((s, i) => apply(i, steps(i), false)); }
else {
  const fit = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); stage.style.transform = `scale(${k}) translate(-50%,-50%)`; };
  addEventListener('resize', fit); fit(); addEventListener('keydown', key);
  stage.addEventListener('click', e => { if (!e.target.closest('a')) e.clientX < innerWidth * .25 ? back() : next(); });
  show((parseInt(location.hash.slice(1)) || 1) - 1, 0);
}
