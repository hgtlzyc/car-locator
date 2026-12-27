// Everything the page does apart from the small demos in demos.js. Without this file the page still reads from top to bottom.
(() => {
'use strict';
const one = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)'), thrifty = navigator.connection?.saveData === true;
const page = document.documentElement; page.classList.add('scripted');

/* Language. The page is written in English, with the Chinese next to each text in data-zh. Scripts pick theirs with say(),
   and draw again when they hear "language". The address (?lang=zh) comes first, then the last choice, then the browser. */
const say = (en, zh) => page.lang === 'en' ? en : zh, listen = redraw => addEventListener('language', redraw);
const tongues = all('[data-language]'), title = document.title, texts = all('[data-zh]'), labels = all('[data-zh-label]'), alts = all('[data-zh-alt]'), screens = all('main img[src*="-en-"]');
for (const e of texts) e.dataset.en = e.textContent;
for (const e of labels) e.dataset.enLabel = e.getAttribute('aria-label');
for (const e of alts) e.dataset.enAlt = e.alt;
function speak(language) {
  const here = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('section, footer'), top = here?.getBoundingClientRect().top;
  page.lang = language === 'zh' ? 'zh-Hans' : 'en'; document.title = say(title, 'Sure - 停车位置记录 · 在线体验');
  for (const e of texts) e.textContent = say(e.dataset.en, e.dataset.zh);
  for (const e of labels) e.setAttribute('aria-label', say(e.dataset.enLabel, e.dataset.zhLabel));
  for (const e of alts) e.alt = say(e.dataset.enAlt, e.dataset.zhAlt);
  for (const i of screens) for (const name of ['srcset', 'src']) i.setAttribute(name, i.getAttribute(name).replace(/-(en|zh)-/g, say('-en-', '-zh-')));
  for (const i of all('.badge img')) { i.src = say('media/img/app-store-badge.svg', 'media/img/app-store-badge-zh.svg'); i.width = say(120, 109); }
  for (const a of all('a[href*="apps.apple.com"]')) a.href = say('https://apps.apple.com/app/id1495605423', 'https://apps.apple.com/app/id1495605423?l=zh-Hans-CN');
  one(`input[name="gallery-language"][value="${say('en', 'zh')}"]`).checked = true;
  for (const r of all('[data-language] input')) r.checked = r.value === say('en', 'zh');
  dispatchEvent(new Event('language')); if (here) scrollBy({ top: here.getBoundingClientRect().top - top, behavior: 'instant' });  // stay at the same section
}
for (const tongue of tongues) {
  tongue.hidden = false;
  tongue.onchange = e => {
    const next = e.target.value, address = new URL(location.href); speak(next); next === 'zh' ? address.searchParams.set('lang', 'zh') : address.searchParams.delete('lang');
    try { localStorage.setItem('language', next); history.replaceState(null, '', address); } catch { /* not kept, for example when opened from disk */ }
  };
}
let first = new URLSearchParams(location.search).get('lang'); try { first ??= localStorage.getItem('language'); } catch { /* not allowed */ }
if (/^zh/i.test(first ?? navigator.language)) speak('zh');

const half = w => ({ 880: 440, 932: 466, 1902: 952 })[w];
const seen = (el, share, tell) => new IntersectionObserver(list => tell(list[list.length - 1].isIntersecting), { threshold: share }).observe(el);

/* Clips: a silent recording lies over the picture of the same screen and shows once it plays. */
const codec = { iphone: 'hvc1.1.6.L123.B0', duo: 'hvc1.1.6.L150.B0' };
const kind = device => device.classList.contains('open') ? 'duo' : 'iphone';
function clip(scene, device, loop) {
  const v = make('video', { muted: true, playsInline: true, loop, preload: 'none', disablePictureInPicture: true, disableRemotePlayback: true, tabIndex: -1 });
  for (const name of ['muted', 'playsinline']) v.setAttribute(name, '');
  v.setAttribute('aria-hidden', 'true');
  const file = `media/video/${scene}-${device}${say('', '-zh')}`;
  v.append(make('source', { src: `${file}-hevc.mp4`, type: `video/mp4; codecs="${codec[device]}"` }), make('source', { src: `${file}.mp4`, type: 'video/mp4' }));
  return v;
}
// Clips wait until the page itself is there, so they never slow it down.
const pageIsHere = document.readyState === 'complete' ? Promise.resolve() : new Promise(done => addEventListener('load', done, { once: true }));
const load = v => { if (v.preload !== 'auto') { v.preload = 'auto'; v.load(); } };
const ready = v => v.readyState > 2 ? Promise.resolve() : new Promise(done => v.addEventListener('canplay', done, { once: true }));
/** Two clips of the same length that start, stop and loop as one. */
function together(videos) {
  let wanted = false, turn = 0; const [first, ...others] = videos;
  const align = () => { for (const v of others) { const off = Math.abs(v.currentTime - first.currentTime); if (off > .08 && off < first.duration - .4) v.currentTime = first.currentTime; } };
  first.addEventListener('timeupdate', align);
  return {
    /** False if the browser does not let clips start on their own. */
    async play() {
      const mine = ++turn; wanted = true; await pageIsHere; if (!wanted || mine !== turn) return true;
      videos.forEach(load); await Promise.all(videos.map(ready));
      if (!wanted || mine !== turn) return true;
      align();
      try { await Promise.all(videos.map(v => v.play())); } catch (error) { if (error.name === 'NotAllowedError') return false; }
      if (wanted) videos.forEach(v => v.classList.add('shown'));
      return true;
    },
    stop() { wanted = false; turn++; videos.forEach(v => v.pause()); }
  };
}
/** Pause or Play, with the sign in front of the word. */
function player(press) {
  const button = make('button', { type: 'button', className: 'pause', onclick: press }), word = make('span'); let on = false;
  button.innerHTML = '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path class="bars" d="M3 2h3.5v12H3zM9.500 2H13v12H9.500z"/><path class="triangle" d="M4 1.600v12.800L14.500 8z"/></svg>'; button.append(word);
  const show = now => { on = now; button.classList.toggle('playing', on); word.textContent = on ? say('Pause', '暂停') : say('Play', '播放'); }; listen(() => show(on));
  return { button, show };
}
for (const pair of all('.pair[data-clip]')) {
  const devices = all('.device', pair); let videos = [], both = null, on = !calm.matches && !thrifty, visible = false;
  const prepare = () => { both?.stop(); videos.forEach(v => v.remove()); videos = devices.map(d => { const v = clip(pair.dataset.clip, kind(d), true); d.append(v); return v; }); both = together(videos); };
  const { button, show } = player(() => { on = !on; show(on); apply(); });
  const apply = async () => { if (!on || !visible) return both.stop(); if (!await both.play()) { on = false; show(on); } };
  prepare(); show(on); pair.append(button); seen(pair, .2, v => { visible = v; apply(); }); listen(() => { prepare(); apply(); });
}

/** A phone that folds: poses it at an angle, from 180, open, to 0, closed, or swings it there. */
function foldable(fold, changed = () => {}) {
  let at = 180, motion = 0; const stop = () => cancelAnimationFrame(motion);
  const pose = angle => {
    at = angle; const shut = 1 - angle / 180, set = (name, value) => fold.style.setProperty(name, value);
    set('--turn', `${180 - angle}deg`); set('--folded', shut.toFixed(3)); set('--shift', `calc(${(-25 * shut).toFixed(2)}% * (1 + var(--grow, 0) * ${shut.toFixed(3)}))`); set('--dim', (.62 * shut).toFixed(3)); set('--bare', (.5 * (1 - Math.max(0, Math.cos(shut * Math.PI)))).toFixed(4));
    fold.classList.toggle('shut', angle <= 1); fold.classList.toggle('flat', angle >= 179.5); changed(angle);
  };
  const swing = (target, arrived = () => {}) => { stop(); const from = at, start = performance.now(), time = calm.matches ? 1 : 950; const step = t => { const k = Math.min(1, (t - start) / time), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; pose(from + (target - from) * e); if (k < 1) motion = requestAnimationFrame(step); else arrived(); }; motion = requestAnimationFrame(step); };
  new ResizeObserver(() => fold.style.setProperty('--ring', `${Math.max(1.5, fold.clientWidth * .009)}px`)).observe(fold);
  return { pose, swing, stop, get at() { return at; } };
}
/** Fills a button with a half-folded phone and what a press will do. */
function folder(button) {
  const word = make('span'); button.innerHTML = '<svg viewBox="0 0 26 22" width="24" height="20" aria-hidden="true"><path d="M12 4.500 4.300 1.800A1.200 1.200 0 0 0 2.700 2.900V17.100a1.500 1.500 0 0 0 1 1.400L12 21.200" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linejoin="round" stroke-linecap="round"/><path d="M12 4.500h9.300a2 2 0 0 1 2 2v12.700a2 2 0 0 1-2 2H12z" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linejoin="round"/></svg>'; button.append(word);
  return open => { word.textContent = open ? say('Close the phone', '合上手机') : say('Open the phone', '展开手机'); };
}

/* The tour at the top: the same five clips, one after the other, on both devices at once. */
const tour = one('[data-tour]');
if (tour) {
  const scenes = [['arrow', 'Arrow', '箭头'], ['spot', 'Spot', '停车位'], ['photo', 'Photo', '照片'], ['widget', 'Widget', '小组件'], ['compass', 'Compass', '指南针']], n = scenes.length, named = i => say(scenes[i][1], scenes[i][2]);
  const devices = all('.device', tour), bar = one('[data-chips]', tour), sets = new Map();
  let now = 0, on = !calm.matches && !thrifty, visible = true;
  const chips = scenes.map((_, i) => make('button', { type: 'button', onclick: () => { if (!calm.matches) { on = true; show(on); } go(i); } }, make('span', { textContent: named(i) }), make('i')));
  const { button: pause, show } = player(() => { on = !on; show(on); on ? go(now, true) : sets.get(now)?.both.stop(); });
  bar.append(...chips); bar.before(pause); bar.hidden = false; show(on);
  const set = i => {
    if (!sets.has(i)) {
      const videos = devices.map(d => { const v = clip(scenes[i][0], kind(d), false); d.append(v); return v; });
      videos[0].addEventListener('ended', () => { if (i === now && on) go((i + 1) % n); });
      sets.set(i, { videos, both: together(videos) });
    }
    return sets.get(i);
  };
  const still = i => devices.forEach(d => {
    const img = one('img', d), wide = kind(d) === 'duo', name = `media/screens/${wide ? 'open' : 'iphone'}-${say('en', 'zh')}-${scenes[i][0]}`, w = wide ? 1902 : 880;
    img.srcset = `${name}-s.avif ${half(w)}w, ${name}.avif ${w}w`; img.src = `${name}.avif`; img.alt = say(`${named(i)}, on ${wide ? 'an open iPhone Duo' : 'iPhone'}`, `${wide ? '展开的 iPhone Duo' : 'iPhone'} 上的${named(i)}`);
  });
  const empty = () => { for (const s of sets.values()) { s.both.stop(); s.videos.forEach(v => v.remove()); } sets.clear(); };
  async function go(i, resume = false) {
    const changed = i !== now; now = i; chips.forEach((c, k) => c.setAttribute('aria-pressed', k === i));
    if (!on || !visible) { if (changed) { empty(); still(i); } return; }
    const s = set(i), late = setTimeout(() => { if (now === i && changed && !s.videos[0].classList.contains('shown')) still(i); }, 700);
    if (!resume) s.videos.forEach(v => { if (v.readyState) v.currentTime = 0; });
    const allowed = await s.both.play(); clearTimeout(late);
    if (!allowed) { on = false; show(on); return; }
    if (now !== i) return;
    const next = (i + 1) % n;
    setTimeout(() => {
      if (now !== i) return;
      for (const [k, old] of sets) if (k !== i && k !== next) { old.both.stop(); old.videos.forEach(v => v.remove()); sets.delete(k); }
      if (visible) set(next).videos.forEach(load);
    }, 500);
  }
  const tick = () => { const v = sets.get(now)?.videos[0]; chips.forEach((c, k) => c.style.setProperty('--done', k === now && v?.duration ? v.currentTime / v.duration : 0)); if (visible && on) requestAnimationFrame(tick); };
  seen(tour, .1, v => { visible = v; if (v) { go(now, true); tick(); } else sets.get(now)?.both.stop(); });
  pause.addEventListener('click', tick); chips.forEach(c => c.addEventListener('click', tick));
  listen(() => { chips.forEach((c, i) => { c.firstChild.textContent = named(i); }); empty(); still(now); go(now, true); });
}

/* Screens: the list of parts fills the folding phone and the gallery. */
const parts = all('#parts [data-scene]').map(d => ({ id: d.dataset.scene, get name() { return one('dt', d).textContent; }, get note() { return one('dd', d).textContent; } }));
const sizes = { iphone: [880, 1800, () => 'iPhone'], closed: [932, 1356, () => say('iPhone Duo, closed', 'iPhone Duo（合上）')], open: [1902, 1338, () => say('iPhone Duo, open', 'iPhone Duo（展开）')] };
const caption = (part, device) => `${part.name}${say(', ', '，')}${sizes[device][2]()}`;
const screen = (img, device, language, part, shown) => { const [w, h] = sizes[device], file = `media/screens/${device}-${language}-${part.id}`; Object.assign(img, { srcset: `${file}-s.avif ${half(w)}w, ${file}.avif ${w}w`, sizes: shown, src: `${file}.avif`, width: w, height: h, alt: caption(part, device) + (language === say('en', 'zh') ? '' : say(', in Simplified Chinese', '，英文界面')) }); return img; };
const chosen = name => one(`input[name="${name}"]:checked`).value;

const stage = one('[data-fold]');
if (stage && parts.length) {
  const fold = one('#fold'), hinge = one('#hinge'), out = one('#hinge-out'), toggle = one('#fold-button'), tabs = one('#fold-tabs'), note = one('#fold-caption'); let now = parts.findIndex(p => p.id === 'route');
  const tell = folder(toggle), phone = foldable(fold, angle => { hinge.value = angle; out.textContent = angle >= 179 ? say('Open', '展开') : angle <= 1 ? say('Closed', '合上') : `${Math.round(angle)}°`; tell(angle > 90); }), { pose, swing } = phone;
  const show = i => {
    now = i; const p = parts[i], language = say('en', 'zh');
    screen(one('#fold-iphone'), 'iphone', language, p, '260px'); screen(one('#fold-outside'), 'closed', language, p, '410px');
    for (const id of ['#fold-left', '#fold-right', '#fold-whole']) screen(one(id), 'open', language, p, '(max-width: 760px) 100vw, 820px'); one('#fold-left').alt = '';
    [...tabs.children].forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); note.textContent = p.note;
    const tab = tabs.children[i]; tabs.scrollTo({ left: tab.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2, behavior: stage.hidden || calm.matches ? 'instant' : 'smooth' });
  };
  tabs.append(...parts.map((p, i) => make('button', { type: 'button', textContent: p.name, onclick: () => show(i) })));
  hinge.oninput = () => { phone.stop(); pose(Number(hinge.value)); }; toggle.onclick = () => swing(Number(hinge.value) > 90 ? 0 : 180);
  // Fingers scroll the page. A mouse can also drag the phone itself.
  const scene = one('.scene', stage); let grab = null; scene.style.cursor = 'grab';
  scene.addEventListener('dragstart', e => e.preventDefault());
  scene.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; phone.stop(); grab = [e.clientX, Number(hinge.value)]; scene.setPointerCapture(e.pointerId); });
  scene.addEventListener('pointermove', e => { if (grab) pose(Math.max(0, Math.min(180, grab[1] - (e.clientX - grab[0]) / scene.clientWidth * 220))); });
  for (const end of ['pointerup', 'pointercancel']) scene.addEventListener(end, () => { if (!grab) return; const a = Number(hinge.value); if (Math.abs(a - grab[1]) > 3) swing(a > 90 ? 180 : 0); grab = null; });
  stage.hidden = false; pose(180); show(now); requestAnimationFrame(() => show(now)); listen(() => { [...tabs.children].forEach((b, i) => { b.textContent = parts[i].name; }); pose(Number(hinge.value)); show(now); });
}

const shots = one('#shots');
if (shots && parts.length) {
  const viewer = one('#viewer'), frame = one('#viewer-frame'), big = one('#viewer-img'), text = one('#viewer-text'); let list = [], at = 0;
  const open = i => { at = (i + list.length) % list.length; const s = list[at], [w, h] = { iphone: [470, 930], closed: [514, 706], open: [979, 697] }[s.device]; frame.className = `device ${s.device}`; frame.style.setProperty('--tall', h / w); screen(big, s.device, s.language, s.part, '92vw'); text.textContent = caption(s.part, s.device); if (!viewer.open) viewer.showModal(); };
  one('#viewer-close').onclick = () => viewer.close(); one('#viewer-prev').onclick = () => open(at - 1); one('#viewer-next').onclick = () => open(at + 1);
  let swipe = null; frame.addEventListener('pointerdown', e => { swipe = e.clientX; frame.setPointerCapture(e.pointerId); }); frame.addEventListener('pointerup', e => { const by = swipe === null ? 0 : e.clientX - swipe; swipe = null; if (Math.abs(by) > 36) open(at + (by < 0 ? 1 : -1)); }); frame.addEventListener('pointercancel', () => { swipe = null; }); frame.addEventListener('dragstart', e => e.preventDefault());
  viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') open(at - 1); if (e.key === 'ArrowRight') open(at + 1); }); viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  const fill = () => {
    const device = chosen('gallery-device'), language = chosen('gallery-language'), wanted = device === 'all' ? Object.keys(sizes) : [device]; list = [];
    shots.className = `shots${device === 'all' ? '' : ' one'}${device === 'open' ? ' wide' : ''}`;
    shots.replaceChildren(...parts.map(part => {
      const set = make('div', { className: 'set' }, ...wanted.map(d => { const i = list.push({ device: d, language, part }) - 1, img = screen(make('img', { loading: 'lazy' }), d, language, part, device !== 'all' ? '340px' : d === 'open' ? '190px' : '95px'); return make('button', { type: 'button', onclick: () => open(i) }, make('div', { className: `device ${d}` }, img)); }));
      return make('div', { className: 'shot' }, make('h3', { textContent: part.name }), set);
    }));
  };
  all('input[name="gallery-device"], input[name="gallery-language"]').forEach(r => { r.onchange = fill; }); one('[data-gallery-controls]').hidden = false; fill(); listen(fill);
}

/* The route along the edge: the pin moves as you scroll. On a touch screen, hold the route and slide to go through the page. */
const rail = one('.rail'), dial = one('#dial'), bar = one('.bar'), badges = all('.lot .badge'); let waiting = false;
const links = all('a', rail), places = links.map(a => one(a.hash)), last = links.length - 1;
function where() {
  waiting = false; const line = innerHeight * .42, tops = places.map(p => p.getBoundingClientRect().top), atEnd = scrollY + innerHeight > document.documentElement.scrollHeight - 3;
  const now = atEnd ? last : Math.max(0, tops.findLastIndex(top => top <= line)), into = now === last ? 0 : Math.max(0, Math.min(1, (line - tops[now]) / (tops[now + 1] - tops[now])));
  rail.style.setProperty('--done', scrollY < 4 ? 0 : (now + into).toFixed(3)); links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  bar.classList.toggle('on', scrollY > 4);
  if (dial && !calm.matches) { const r = dial.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) dial.style.rotate = `${((r.top - innerHeight * .2) / 24).toFixed(2)}deg`; }
}
// One App Store badge on screen at a time: the header shows its own while no bigger one is in view.
// While the page travels, after a tap on a link inside it or on the status bar, the header holds still and catches up on arrival.
let travelling = false, arriving = 0, before = { y: scrollY, t: 0 };
const dock = () => bar.classList.toggle('store', !badges.some(b => { const r = b.getBoundingClientRect(); return r.bottom > bar.offsetHeight && r.top < innerHeight; }));
const arrive = () => { clearTimeout(arriving); travelling = false; dock(); }, soon = time => { clearTimeout(arriving); arriving = setTimeout(arrive, time); };
document.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) { travelling = true; soon(500); } });
addEventListener('scroll', () => { const y = scrollY, t = performance.now(), fast = Math.abs(y - before.y) > 4 * (t - before.t); before = { y, t }; soon(250); if (!travelling && !fast) dock(); }, { passive: true });
addEventListener('scrollend', arrive); addEventListener('resize', dock); dock();
addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(where); } }, { passive: true }); addEventListener('resize', where); where();
// By touch: a swipe over the route scrolls the page as anywhere else. A tap opens it. Holding it opens it and lets you slide through the page.
// Scripts have changed the height of the page, so go to the part in the address again. Safari may not have gone there at all, and the demos only show once their script has run.
const asked = document.getElementById(location.hash.slice(1)), demosAreHere = new Promise(done => addEventListener('DOMContentLoaded', done, { once: true }));
if (asked) for (const wait of [Promise.resolve(), demosAreHere, pageIsHere]) wait.then(() => { if (scrollY < 4 || Math.abs(asked.getBoundingClientRect().top) < 400) asked.scrollIntoView({ behavior: 'instant' }); });
let start = 0, opening = 0, closing = 0, sliding = false, picked = -1;
const show = open => { clearTimeout(closing); rail.classList.toggle('unrolled', open); }, later = time => { clearTimeout(closing); closing = setTimeout(() => show(false), time); };
const slide = y => { const box = rail.firstElementChild.getBoundingClientRect(), i = Math.max(0, Math.min(last, Math.floor((y - box.top) / box.height * (last + 1)))); if (i !== picked) { picked = i; places[i].scrollIntoView({ behavior: 'instant' }); } };
rail.addEventListener('touchstart', e => { start = e.touches[0].clientY; clearTimeout(closing); const y = start; if (!rail.classList.contains('unrolled')) opening = setTimeout(() => { sliding = true; picked = -1; show(true); slide(y); }, 170); }, { passive: true });
rail.addEventListener('touchmove', e => { const y = e.touches[0].clientY; if (!sliding && rail.classList.contains('unrolled') && Math.abs(y - start) > 6) { sliding = true; picked = -1; } if (sliding) { if (e.cancelable) e.preventDefault(); slide(y); } else if (Math.abs(y - start) > 6) clearTimeout(opening); }, { passive: false });
for (const end of ['touchend', 'touchcancel']) rail.addEventListener(end, () => { clearTimeout(opening); if (sliding) { sliding = false; later(800); } else if (rail.classList.contains('unrolled')) later(3500); });
rail.addEventListener('click', e => { if (matchMedia('(hover: hover)').matches) return; if (!rail.classList.contains('unrolled')) { e.preventDefault(); show(true); later(3500); } else if (e.target.closest('a')) later(500); });
document.addEventListener('pointerdown', e => { if (!rail.contains(e.target)) show(false); });
})();
