// The small demos. They show how the app looks and behaves, with drawings and numbers made for this page.
(() => {
'use strict';
const one = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
// The language of the page. Demos draw again when it changes.
const say = (en, zh) => document.documentElement.lang === 'en' ? en : zh, listen = redraw => addEventListener('language', redraw);
// A text that changes keeps the room of the longest thing it can say, so nothing around it jumps. Returns how to change it.
const steady = (e, choices) => {
  const line = text => Object.assign(document.createElement('span'), { textContent: text }), now = line(''), room = () => e.replaceChildren(now, ...choices().map(line));
  e.classList.add('steady'); room(); listen(room); return text => { now.textContent = text; };
};
const calm = matchMedia('(prefers-reduced-motion: reduce)'), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* Walk the street */
const canvas = one('#street');
if (canvas) {
  const frame = one('#walk-frame'), c = canvas.getContext('2d'), inputs = { walk: one('#walk'), look: one('#look'), tilt: one('#tilt'), size: one('#size') };
  // The picture: its size, the point where the street ends, and the back of the car
  const street = { w: 2186, h: 4144, end: [820, 1584], car: [1625, 1676] }, FAR = 20, NEAR = 4, NEARBY = 6, TURN = Math.PI / 180;
  const goal = { walk: 0, look: 0, tilt: 0, size: 1 }, now = { ...goal }; let compass = 0, rise = null, beam = true, yards = false, W = 0, H = 0, running = false, pictures = null;
  const picture = src => new Promise(done => { const i = new Image(); i.onload = () => done(i); i.src = src; });
  const metres = () => mix(FAR, NEAR, now.walk), read = m => yards ? `${+(m * 1.0936).toFixed(1)} ${say('yd', '码')}` : `${+m.toFixed(1)} ${say('m', '米')}`, error = () => yards ? say('±5yd', '±5 码') : say('±5m', '±5 米');

  function draw() {
    if (!pictures || !W) return;
    const [photo, pin] = pictures, zoom = 1 + 1.75 * now.walk ** 1.35, k = Math.max(W / street.w, H / street.h) * 1.14 * zoom * (1 + .24 * Math.abs(now.tilt)), halfW = W / 2 / k, halfH = H / 2 / k, tall = H > W * 1.1;
    // Walking zooms into the picture, and you turn toward the car as you get closer.
    const ahead = clamp(mix(1006, street.car[0] - 102, now.walk ** .8), halfW, street.w - halfW), x = now.look < 0 ? mix(ahead, halfW, -now.look) : mix(ahead, street.w - halfW, now.look);
    // Looking up or down moves the view over the picture, at most by a third of the screen.
    const level = clamp(street.end[1] + .17 * H / k, halfH, street.h - halfH), reach = .32 * H / k, y = now.tilt > 0 ? mix(level, Math.max(halfH, level - reach), now.tilt) : mix(level, Math.min(street.h - halfH, level + reach), -now.tilt), at = ([px, py]) => [W / 2 + (px - x) * k, H / 2 + (py - y) * k];
    c.imageSmoothingQuality = 'high'; c.drawImage(photo, x - halfW, y - halfH, 2 * halfW, 2 * halfH, 0, 0, W, H);
    const horizon = at(street.end), car = at(street.car), unit = tall ? H / 900 : Math.max(H, W * .72) / 760, focus = .826 * Math.max(W, H);

    // The compass stands around you: it fades in while it rises from far below, and leaves the same way.
    if (compass > .01) {
      const facing = 350 + Math.atan((x - street.end[0]) * k / zoom / focus) / TURN, base = horizon[1] + (1 - compass) * .498 * focus; c.globalAlpha = compass; c.fillStyle = '#0981b6'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      for (let a = 270; a <= 430; a += 10) {
        const off = a - facing; if (Math.abs(off) > 50) continue;
        const px = W / 2 + focus * Math.tan(off * TURN), name = { 0: say('N', '北'), 90: say('E', '东'), 270: say('W', '西') }[a % 360], letter = name || String(a % 360), z = (name ? 76 : 36) * unit;
        c.font = `700 ${z}px "DIN Alternate", "Avenir Next", system-ui, "PingFang SC", sans-serif`; c.fillText(letter, px, base + 2 * unit); c.fillRect(px - 7 * unit, base + 26 * unit, 14 * unit, 48 * unit);
      }
      c.globalAlpha = 1;
    }

    // The arrow floats at a fixed place just below the middle of the screen, and turns in 3D until it points at the car.
    const pinW = 38 * unit * (1 + 1.5 * now.walk), pinH = pinW * pin.height / pin.width, goalPoint = [car[0], car[1] - pinH * .34];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], even = v => v.map(n => n / Math.hypot(...v));
    const tilt = Math.atan((H / 2 - horizon[1]) / focus), aim = even([(goalPoint[0] - W / 2) / focus, (goalPoint[1] - H / 2) / focus, 1]), side = even(cross(aim, [0, -Math.cos(tilt), -Math.sin(tilt)])), lid = cross(side, aim);
    // Corners as [to the side, forward]: the tip, the head and the slanted tail
    const outline = [[0, .175], [.061, .11], [.038, .11], [.038, -.255], [-.038, -.205], [-.038, .11], [-.061, .11]], corner = ([a, b], h) => [0, .196, 1].map((v, i) => v + now.size * (side[i] * a + aim[i] * b + lid[i] * h));
    const over = outline.map(p => corner(p, .008)), under = outline.map(p => corner(p, -.008)), flat = p => [W / 2 + focus * p[0] / p[2], H / 2 + focus * p[1] / p[2]], tip = flat(over[0]), end = flat(under[3]);
    const face = (points, fill) => { c.beginPath(); points.map(flat).forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = fill; c.lineWidth = .7; c.lineJoin = 'round'; c.stroke(); };
    const shade = (a, b) => { const g = c.createLinearGradient(0, tip[1], 0, Math.max(end[1], tip[1] + 1)); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    if (car[0] > -pinW && car[0] < W + pinW) c.drawImage(pin, car[0] - pinW / 2, car[1] - pinH, pinW, pinH);
    if (beam) { const far = Math.hypot(goalPoint[0] - tip[0], goalPoint[1] - tip[1]) || 1, nx = -(goalPoint[1] - tip[1]) / far, ny = (goalPoint[0] - tip[0]) / far, w1 = 1.9 * unit, w2 = .6 * unit; c.fillStyle = '#16f21a'; c.beginPath(); c.moveTo(tip[0] + nx * w1, tip[1] + ny * w1); c.lineTo(goalPoint[0] + nx * w2, goalPoint[1] + ny * w2); c.lineTo(goalPoint[0] - nx * w2, goalPoint[1] - ny * w2); c.lineTo(tip[0] - nx * w1, tip[1] - ny * w1); c.fill(); }
    outline.forEach((p, i) => { const j = (i + 1) % outline.length, q = outline[j], out = side.map((v, n) => v * (p[1] - q[1]) - aim[n] * (p[0] - q[0])); if (dot(out, over[i]) < 0) face([over[i], over[j], under[j], under[i]], shade('#ad2140', '#db2d35')); });
    face(over, shade('#a51d42', '#cf2a37'));

    const m = metres(), tx = W / 2, ty = H - (tall ? 78 : 58) * unit; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = beam ? 'rgba(0, 255, 0, .84)' : '#34c759'; c.font = `700 ${50 * unit}px system-ui, sans-serif`; c.fillText(say(read(m).replace(' ', ''), read(m)), tx, ty);
    c.fillStyle = '#45a5ee'; c.font = `600 ${24 * unit}px system-ui, sans-serif`; c.fillText(error(), tx, ty + 30 * unit);
    if (m <= NEARBY + .01) {
      const bw = W * (tall ? .84 : .74), bh = 132 * unit, by = (tall ? 104 : 46) * unit; c.fillStyle = 'rgba(244, 246, 248, .86)'; c.beginPath(); c.roundRect(W / 2 - bw / 2, by, bw, bh, 5 * unit); c.fill();
      c.fillStyle = '#0a6db3'; c.font = `600 ${23 * unit}px system-ui, sans-serif`; c.fillText(say('Your car is nearby', '您的车辆就在附近'), W / 2, by + 44 * unit); c.fillText(say('accuracy:', '当前精度:'), W / 2, by + 86 * unit); c.fillText(error(), W / 2, by + 114 * unit);
    }
    const close = m <= NEARBY + .01; canvas.setAttribute('aria-label', say(`The street through the camera. The arrow points to the car, ${read(m)} away.${close ? ' Your car is nearby.' : ''}`, `相机画面中的街道。箭头指向 ${read(m)}外的车。${close ? '您的车辆就在附近。' : ''}`));
  }
  // Values glide to where the controls put them, the compass takes a second at a steady speed, and drawing stops once all are there.
  function step(time) { let moving = false; if (rise) { rise.since ??= time; const p = calm.matches ? 1 : clamp((time - rise.since) / 1000, 0, 1); compass = mix(rise.from, rise.to, p); if (p < 1) moving = true; else rise = null; } for (const key in goal) { const d = goal[key] - now[key]; if (Math.abs(d) < .0015 || calm.matches) now[key] = goal[key]; else { now[key] += d * .16; moving = true; } } draw(); if (moving) requestAnimationFrame(step); else running = false; }
  const wake = () => { if (!running) { running = true; requestAnimationFrame(step); } };
  function sync() {
    goal.walk = inputs.walk.value / 100; goal.look = inputs.look.value / 100; goal.tilt = inputs.tilt.value / 100; goal.size = inputs.size.value / 100; const look = Number(inputs.look.value), tilt = Number(inputs.tilt.value);
    one('#walk-out').textContent = read(mix(FAR, NEAR, goal.walk)); one('#look-out').textContent = Math.abs(look) < 6 ? say('Ahead', '正前方') : look < 0 ? say('Left', '左') : say('Right', '右'); one('#tilt-out').textContent = Math.abs(tilt) < 6 ? say('Level', '平视') : tilt < 0 ? say('Down', '下') : say('Up', '上'); one('#size-out').textContent = `${inputs.size.value}%`; wake();
  }
  const flip = (id, act) => { const b = one(id); b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); act(on); wake(); }; };
  Object.values(inputs).forEach(i => { i.oninput = sync; }); flip('#beam', on => { beam = on; }); flip('#needle', on => { rise = { from: compass, to: on ? 1 : 0 }; }); all('input[name="units"]').forEach(r => { r.onchange = () => { yards = r.value === 'imperial'; sync(); }; });
  // The devices differ in height. The page moves along, so the button under your finger stays there.
  all('input[name="walk-device"]').forEach(r => { r.onchange = () => { const top = r.getBoundingClientRect().top; frame.className = `device ${r.value}`; scrollBy({ top: r.getBoundingClientRect().top - top, behavior: 'instant' }); }; });
  // Fingers scroll the page, so only the controls look around. A mouse scrolls with its wheel, so it can also drag the street. A tap switches the beam.
  let grab = null, far = 0;
  canvas.addEventListener('pointerdown', e => { far = 0; if (e.pointerType !== 'mouse') return; grab = { x: e.clientX, y: e.clientY, look: Number(inputs.look.value), tilt: Number(inputs.tilt.value) }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!grab) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; far = Math.max(far, Math.abs(dx), Math.abs(dy)); inputs.look.value = clamp(grab.look - dx / W * 170, -100, 100); inputs.tilt.value = clamp(grab.tilt + dy / H * 240, -100, 100); sync(); });
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { grab = null; });
  canvas.addEventListener('click', () => { if (far < 6) one('#beam').click(); });
  // On iPhone the picture starts below the status bar, like its screenshots, so the drawing starts that much above the canvas.
  new ResizeObserver(() => { const r = canvas.getBoundingClientRect(), p = Math.min(2.5, devicePixelRatio || 1), above = frame.classList.contains('iphone') ? r.height * 56 / 900 : 0; W = r.width; H = r.height + above; canvas.width = Math.round(r.width * p); canvas.height = Math.round(r.height * p); c.setTransform(p, 0, 0, p, 0, -above * p); draw(); }).observe(canvas);
  const near = new IntersectionObserver(async list => {
    if (!list.some(e => e.isIntersecting)) return; near.disconnect(); pictures = await Promise.all([picture('media/img/street.avif'), picture('media/img/pin.png')]);
    canvas.hidden = false; canvas.setAttribute('role', 'img'); one('img', frame).hidden = true; one('[data-walk-controls]').hidden = false; sync(); listen(sync);
  }, { rootMargin: '900px' }); near.observe(frame);
  one('[data-walk-controls]').addEventListener('submit', e => e.preventDefault());
}

/* The widget with a photo, without one, and with nothing saved */
const home = one('[data-widget]');
if (home) {
  // Without a photo, the widget shows the app's own pin and map on its blue.
  const photo = '<img class="photo" src="media/img/parking-photo.avif" alt="">', locator = '<img class="locator" src="media/img/locator.png" alt="" width="280" height="226">', plain = `<span class="plain">${locator}</span>`;
  const map = '<svg viewBox="0 0 18 16" width="15" height="13" aria-hidden="true"><path d="M.500 2.600 5.600.700v12.600L.500 15.200zM6.700.700l4.600 1.900v12.600l-4.600-1.900zM12.400 2.600l5.100-1.900v12.600l-5.100 1.900z" fill="currentColor"/></svg>';
  const time = () => say('1 hour, 25 minutes', '1小时25分钟'), place = () => say('Presidio<br>San Francisco', '旧金山要塞<br>旧金山'), facts = () => `<span class="facts"><span><small>${say('Parked for', '已停车')}</small><b>${time()}</b></span><span>${place()}</span></span>`, small = (dark = '') => `<span class="facts${dark}"><b>${time()}</b><br>${place()}</span>`;
  const none = () => `<span class="none">${locator}<b>${say('No Spot Saved', '未保存停车位置')}</b><i>${map}${say('Select on Map', '在地图上选择')}</i></span>`, back = () => say('The app opens its map, with your spot and the walk back.', 'App 会打开地图，显示您的停车位置和回去的路。');
  const states = { photo: () => [photo + facts(), photo + small(' over'), back()], plain: () => [plain + facts(), plain + small(), back()], none: () => [none(), none(), say('The app opens its map, so you can save your spot.', 'App 会打开地图，让您保存停车位置。')] };
  const tiles = [one('#tile-medium'), one('#tile-small')], caption = one('#widget-caption'), state = () => states[one('input[name="widget-state"]:checked').value]();
  const show = () => { const s = state(); tiles[0].innerHTML = s[0]; tiles[1].innerHTML = s[1]; caption.textContent = say('Tap a widget to see what it does.', '轻点小组件，看看它会做什么。'); tiles.forEach((t, i) => t.setAttribute('aria-label', i ? say('Small widget', '小号小组件') : say('Medium widget', '中号小组件'))); };
  all('input[name="widget-state"]').forEach(r => { r.onchange = show; });
  tiles.forEach(t => { t.onclick = () => { caption.textContent = state()[2]; t.classList.add('tapped'); setTimeout(() => t.classList.remove('tapped'), 180); }; }); home.hidden = false; show(); listen(show);
}

/* The map button's icon, drawn here: a target whose ring closes in on its dot. The dot becomes the start of a route, and a pin
   grows at the other end. `at` runs from 0, the target, to 1, the route. The box is 100 by 100. */
const curve = (x1, y1, x2, y2) => x => { let low = 0, high = 1, t = x; const on = (a, b) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3; for (let i = 0; i < 22; i++) { if (on(x1, x2) < x) low = t; else high = t; t = (low + high) / 2; } return on(y1, y2); };
const both = curve(.7, 0, .3, 1), run = curve(.4, 0, .3, 1), land = curve(.3, 0, .3, 1), soft = curve(.42, 0, .58, 1), part = (at, from, to) => clamp((at - from) / (to - from), 0, 1);
function focusIcon(group, corners) {
  const add = (tag, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); group.append(e); return e; }, ink = '#0076ba', line = { fill: 'none', stroke: ink, 'stroke-width': 5.1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const route = add('path', { ...line, d: 'M30.7 72.7H59.2C63.2 72.7 66.5 69.5 66.5 65.5V63.5', pathLength: 1, 'stroke-dasharray': '1 1' });
  const pin = add('path', { fill: 'url(#pin-red)', 'fill-rule': 'evenodd', d: 'M0-50C7.2-50 11.05-43.8 11.05-38.8 11.05-31.4 1.3-1.5 0 0-1.3-1.5-11.05-31.4-11.05-38.8-11.05-43.8-7.2-50 0-50ZM0-45.5A6.7 6.7 0 1 0 0-32.1 6.7 6.7 0 1 0 0-45.5Z' });
  const ring = add('circle', line), ticks = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(way => [way, add('path', line)]), dot = add('circle', { fill: ink });
  return at => {
    const close = both(part(at, 0, .467)), move = both(part(at, .133, .6)), x = mix(50, 30.7, move), y = mix(50, 72.7, move), near = mix(15.35, 2.3, close), far = mix(24.4, 3.4, close), grown = land(part(at, .633, 1));
    for (const [e, r] of [[ring, near], [dot, mix(6.8, 7.4, move)]]) { e.setAttribute('cx', x); e.setAttribute('cy', y); e.setAttribute('r', r); }
    for (const [[dx, dy], e] of ticks) e.setAttribute('d', `M${x + dx * near} ${y + dy * near}L${x + dx * far} ${y + dy * far}`);
    route.setAttribute('stroke-dashoffset', 1 - run(part(at, .433, .833))); route.setAttribute('opacity', part(at, .433, .467)); pin.setAttribute('transform', `translate(66.5 64.2) scale(${grown})`); pin.setAttribute('visibility', grown > .001 ? 'visible' : 'hidden');
    corners(mix(50, 22.7, soft(at)));
  };
}
/** Moves an icon to either end at a steady pace, from wherever it has got to. */
function glider(draw, changed = () => {}) {
  let at = 0, goal = 0, frame = 0, last = 0; const show = () => { draw(at); changed(at, at !== goal); };
  const me = { pace: 1, get at() { return at; }, get goal() { return goal; }, set(v) { cancelAnimationFrame(frame); at = goal = v; show(); },
    to(v) { cancelAnimationFrame(frame); goal = v; if (calm.matches) { at = v; return show(); } last = performance.now(); const step = t => { const by = Math.max(0, t - last) / 500 * me.pace; last = t; at = goal > at ? Math.min(goal, at + by) : Math.max(goal, at - by); show(); if (at !== goal) frame = requestAnimationFrame(step); }; frame = requestAnimationFrame(step); } };
  return me;
}

/* One button on the map */
const lab = one('[data-mapdemo]');
if (lab) {
  const view = one('#mapview'), world = one('#mapworld'), route = one('#maproute'), button = one('#mapbutton'), icon = glider(focusIcon(one('#mapicon'), r => { button.style.borderRadius = `${r}%`; })), forget = one('#map-forget');
  const poses = { me: [320 - 112 * 2.1, 225 - 128 * 2.1, 2.1], route: [320 - 285 * 1.12, 225 - 270 * 1.12, 1.12] }; let mode = 'me', saved = true, pose = [...poses.me], motion = 0;
  const paint = () => world.setAttribute('transform', `translate(${pose[0].toFixed(1)} ${pose[1].toFixed(1)}) scale(${pose[2].toFixed(3)})`);
  const glide = to => { cancelAnimationFrame(motion); const from = [...pose], start = performance.now(), time = calm.matches ? 1 : 620; const step = t => { const k = Math.min(1, (t - start) / time), e = 1 - (1 - k) ** 3; pose = from.map((v, i) => mix(v, to[i], e)); paint(); if (k < 1) motion = requestAnimationFrame(step); }; motion = requestAnimationFrame(step); };
  const notes = () => ({
    me: say('Zoomed in on you. The button shows a route: tap it to see the whole way back.', '地图已放大到您的位置。按钮显示的是路线：轻点即可看到整条回去的路。'),
    route: say('You, your car and the whole route. The button shows a target: tap it to return to where you are.', '您、您的车和整条路线都在画面里。按钮显示的是准星：轻点即可回到您的位置。'),
    free: say('You moved the map, so the app leaves it where you put it. One tap brings you back.', '您移动了地图，App 就让它停在那里。轻点一下按钮即可回来。'),
    unsaved: say('Nothing is saved, so there’s no route to show. The button only finds you.', '没有保存位置，也就没有路线可显示。按钮只会找到您自己。'),
  });
  const names = () => [say('Remove saved location', '删除保存的位置'), say('Save car location', '保存车的位置')], note = steady(one('#map-caption'), () => Object.values(notes())), name = steady(forget, names);
  const tell = () => {
    const next = mode === 'me' && saved ? 1 : 0; if (next !== icon.goal) icon.to(next); button.setAttribute('aria-label', next ? say('Show the whole route', '显示完整路线') : say('Show where I am', '显示我的位置')); name(names()[saved ? 0 : 1]); route.style.opacity = saved ? 1 : 0;
    note(notes()[saved ? mode : 'unsaved']);
  };
  const go = next => { target = null; mode = next; if (poses[next]) glide(poses[next]); tell(); }, tap = () => go(mode === 'me' && saved ? 'route' : 'me');
  one('#map-tap').onclick = tap; button.onclick = tap;
  // Only the buttons move the map, so a finger on it scrolls the page. The arrows move your view, like a camera, so the map slides the other way. Zooming keeps the middle in place. Both stop before the drawing ends.
  const within = ([x, y, k]) => [clamp(x, 640 - 940 * k, 280 * k), clamp(y, 450 - 860 * k, 380 * k), k], ways = { left: [190, 0], right: [-190, 0], up: [0, 150], down: [0, -150], in: [0, 0, 1.6], out: [0, 0, 1 / 1.6] };
  const zoom = ([x, y, k], by) => { const next = clamp(k * by, .82, 4.4), r = next / k; return within([320 - (320 - x) * r, 225 - (225 - y) * r, next]); };
  let target = null; const nudge = (way, part = 1) => { const [dx, dy, by = 1] = ways[way], [x, y, k] = target ?? pose; target = zoom([x + dx * part, y + dy * part, k], by ** part); glide(target); if (mode !== 'free') { mode = 'free'; tell(); } };
  // As on a game pad: a tap moves one step, holding keeps going, and two thumbs can move and zoom together. A finger that starts to scroll the page moves nothing.
  for (const b of all('[data-way]', lab)) {
    const way = b.dataset.way; let beat = 0, held = false, from = [0, 0]; const more = () => { nudge(way, held ? .14 : 1); held = true; beat = setTimeout(more, 50); }, stop = () => clearTimeout(beat);
    b.onpointerdown = e => { stop(); held = false; from = [e.clientX, e.clientY]; if (e.button === 0 && !e.ctrlKey) beat = setTimeout(more, 320); }; b.onpointermove = e => { if (!held && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 6) stop(); }; b.onpointerup = b.onpointerleave = b.onpointercancel = stop;
    b.onclick = e => { if (!held || !e.detail) nudge(way); held = false; };
  }
  forget.onclick = () => { saved = !saved; forget.setAttribute('aria-pressed', !saved); if (!saved && mode === 'route') go('me'); else tell(); };
  route.style.transition = calm.matches ? '' : 'opacity .25s'; lab.hidden = false; icon.set(1); paint(); tell(); listen(tell);
}

/* The same button, large, to tap and to drag through */
const morph = one('#morph');
if (morph) {
  const range = one('#morph-at'), out = one('#morph-out'), play = one('#morph-play'), slow = one('#morph-slow'), caption = one('#morph-caption');
  const says = at => at <= 0 ? say('A target. A tap takes the map to where you are.', '准星：轻点后地图会回到您的位置。') : at >= 1 ? say('A route. A tap shows the whole way back to the car.', '路线：轻点后显示走回车旁的整条路。') : at < .45 ? say('The ring and its ticks close in on the dot.', '圆环和刻度向中间的圆点收拢。') : at < .64 ? say('The dot has become the start of the route, and the line runs out of it.', '圆点变成路线的起点，线条从这里延伸出去。') : say('The pin grows at the other end.', '图钉在另一端长出来。');
  const tell = at => {
    range.value = Math.round(at * 100); out.textContent = `${(at / 2).toFixed(2)} ${say('s', '秒')}`; const text = says(at); if (caption.textContent !== text) caption.textContent = text; morph.setAttribute('aria-label', at < .5 ? say('Show where I am', '显示我的位置') : say('Show the whole route', '显示完整路线'));
  };
  const icon = glider(focusIcon(one('#morphicon'), r => { morph.style.borderRadius = `${r}%`; }), tell);
  const turn = () => icon.to(icon.at === icon.goal ? (icon.at > .5 ? 0 : 1) : 1 - Math.round(icon.goal));
  morph.onclick = turn; play.onclick = turn; range.oninput = () => icon.set(range.value / 100); slow.onclick = () => { const on = slow.getAttribute('aria-pressed') !== 'true'; slow.setAttribute('aria-pressed', on); icon.pace = on ? .15 : 1; };
  one('[data-morph]').hidden = false; icon.set(0); listen(() => tell(icon.at));
}

/* The dial behind the compass */
const marks = one('#dial-marks');
if (marks) { const paint = () => { marks.replaceChildren(); const put = (tag, attrs, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; marks.append(e); }; for (let a = 0; a < 360; a += 5) put('path', { d: `M0-${a % 30 ? 284 : 288}V-${a % 30 ? 272 : 262}`, transform: `rotate(${a})` }); for (let a = 0; a < 360; a += 30) put('text', { y: -226, transform: `rotate(${a})`, ...(a === 0 && { class: 'north' }) }, { 0: say('N', '北'), 90: say('E', '东'), 180: say('S', '南'), 270: say('W', '西') }[a] || String(a)); }; paint(); listen(paint); }
})();
