// FAQs: one answer open at a time, and the arrival. The instructor cards turn over, slide
// together and become the sheet. Tied to the scroll over about one screen, both ways.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var section = document.querySelector('.faq'), crew = document.querySelector('.crew');
  var sheet = section.querySelector('.faq__sheet'), title = section.querySelector('.faq__title');
  var rows = Array.prototype.slice.call(sheet.children);
  var list = crew.querySelector('.crew__cards'), cards = Array.prototype.slice.call(list.children);

  // ---- questions ------------------------------------------------------------
  rows.forEach(function (row) {
    row.querySelector('button').addEventListener('click', function () {
      var opening = !row.classList.contains('is-open');
      rows.forEach(function (r) {
        var on = r === row && opening;
        r.classList.toggle('is-open', on);
        r.querySelector('button').setAttribute('aria-expanded', on);
      });
    });
  });

  // ---- arrival --------------------------------------------------------------
  function part(v, a, b) { return Math.min(1, Math.max(0, (v - a) / (b - a))); }
  function both(t) { return t * t * (3 - 2 * t); }
  function press(t, from) { return t < 0.75 ? from + (0.96 - from) * Math.pow(t / 0.75, 2) : 0.96 + 0.04 * (t - 0.75) / 0.25; }
  var FLAT = 0.66, copies = [], layer, now = -1, frame = 0, last = 0, live = false, spot, lastY = -1;

  function build() {
    if (layer) return;
    layer = document.createElement('div');
    layer.className = 'turn';
    layer.setAttribute('aria-hidden', 'true');
    cards.forEach(function (card, i) {
      var hold = document.createElement('div'), front = document.createElement('div'), back = document.createElement('div');
      hold.className = 'turn__card';
      back.className = 'turn__back';
      front.innerHTML = card.innerHTML;          // a picture of the card, nothing in it can be pressed
      front.querySelectorAll('button').forEach(function (b) { var s = document.createElement('span'); s.textContent = b.textContent; b.replaceWith(s); });
      front.querySelectorAll('img').forEach(function (m) { m.removeAttribute('loading'); m.decoding = 'sync'; });
      hold.appendChild(back); hold.appendChild(front);
      layer.appendChild(hold);
      copies.push({ el: hold, front: front, back: back, from: card, i: i });
    });
    document.body.appendChild(layer);
  }
  function place(el, root) {
    var x = 0, y = 0;
    while (el && el !== root) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x: x, y: y };
  }
  function measure() {
    var s = place(sheet, section), wide = sheet.offsetWidth, tall = sheet.offsetHeight;
    var across = getComputedStyle(list).gridTemplateColumns.split(' ').length, down = Math.ceil(cards.length / across);
    spot = { x: s.x, y: s.y };
    copies.forEach(function (c) {
      var style = getComputedStyle(c.from), at = place(c.from, crew), n = c.i;
      c.w = c.from.offsetWidth; c.h = c.from.offsetHeight;
      c.x = at.x + c.w / 2; c.y = at.y + c.h / 2;
      c.tilt = c.from.classList.contains('is-on') ? 0 : parseFloat(style.getPropertyValue('--r')) || 0;
      // its share of the sheet; a short last row stretches to fill the width
      var row = Math.floor(n / across), inRow = Math.min(across, cards.length - row * across), tw = wide / inRow, th = tall / down;
      c.tx = tw * (n % across + 0.5); c.ty = th * (row + 0.5);
      c.sx = (tw + 1) / c.w; c.sy = (th + 1) / c.h;
      c.el.style.width = c.w + 'px'; c.el.style.height = c.h + 'px';
      c.front.className = c.from.className;      // same colours and circle as the real card right now
      c.front.style.setProperty('--tt', style.getPropertyValue('--tt') || '-1.6deg');
      var ring = c.front.querySelector('.card__ring'), real = c.from.querySelector('.card__ring');
      if (ring) ring.remove();
      if (real) c.front.appendChild(real.cloneNode(true));
      var cover = c.front.querySelector('.card__cover');
      if (cover) cover.className = c.from.querySelector('.card__cover').className;
    });
  }

  // px scrolled since the start: the FAQs may peek in by a tenth of a screen while the real cards still react to him
  function risen() { return Math.max(0, window.innerHeight * 0.9 - section.getBoundingClientRect().top); }
  function goal() { return Math.min(1, risen() / (window.innerHeight * 0.85)); }
  function paint() {
    var v = now, busy = v > 0 && v < 1, turning = v > 0 && v < FLAT + 0.05;
    var box = section.getBoundingClientRect(), home = crew.getBoundingClientRect(), up = risen();
    list.classList.toggle('is-away', busy);
    layer.style.visibility = turning ? 'visible' : '';
    if (turning) {
      layer.style.opacity = (1 - part(v, FLAT, FLAT + 0.05)).toFixed(2);
      copies.forEach(function (c) {
        var i = Math.min(c.i, 8), f = both(part(v, 0.02 + i * 0.045, 0.2 + i * 0.045)), t = both(part(v, 0.32 + i * 0.018, 0.54 + i * 0.018));
        var x0 = home.left + c.x, y0 = home.top + c.y + up;       // it stays where it was while the page moves on
        var x = x0 + (box.left + spot.x + c.tx - x0) * t, y = y0 + (box.top + spot.y + c.ty - y0) * t;
        var turn = f * 180, lift = 1 + 0.07 * Math.sin(f * Math.PI);
        c.el.style.transform = 'translate3d(' + (x - c.w / 2).toFixed(1) + 'px,' + (y - c.h / 2).toFixed(1) + 'px,0) perspective(1100px) rotate(' + (c.tilt * (1 - t)).toFixed(2) + 'deg) rotateY(' + turn.toFixed(1) + 'deg) scale(' + (lift * (1 + (c.sx - 1) * t)).toFixed(4) + ',' + (lift * (1 + (c.sy - 1) * t)).toFixed(4) + ')';
        c.el.style.zIndex = f > 0 && f < 1 ? 2 : 1;
        c.front.style.visibility = turn < 90 ? '' : 'hidden';
        c.back.style.visibility = turn < 90 ? 'hidden' : '';
        c.back.style.setProperty('--lift', (1 - t).toFixed(2));
      });
    }
    sheet.style.opacity = busy && v < FLAT ? 0 : '';
    var st = busy ? part(v, 0.54, 0.64) : 1;
    title.style.opacity = st < 1 ? Math.min(1, st * 3) : '';
    title.style.transform = st < 1 ? 'scale(' + press(st, 2).toFixed(3) + ')' : '';
    rows.forEach(function (r, i) {
      var line = busy ? part(v, FLAT + 0.03 + i * 0.03, FLAT + 0.11 + i * 0.03) : 1, q = busy ? part(v, FLAT + 0.05 + i * 0.03, FLAT + 0.12 + i * 0.03) : 1, head = r.firstElementChild;
      if (line < 1) r.style.setProperty('--l', both(line).toFixed(3)); else r.style.removeProperty('--l');
      head.style.opacity = q < 1 ? Math.min(1, q * 3) : '';
      head.style.transform = q < 1 ? 'scale(' + press(q, 1.12).toFixed(3) + ')' : '';
    });
  }

  function moved() { var y = window.scrollY, m = y !== lastY; lastY = y; return m; }
  function tick(time) {
    var dt = Math.min(50, time - last || 16), to = goal();
    last = time;
    if (Math.abs(to - now) > 0.7) now = to;      // jumped there, don't replay it
    now += (to - now) * (1 - Math.exp(-dt / 60));
    if (Math.abs(to - now) < 0.0015) now = to;
    paint();
    frame = now === to && (now === 0 || now === 1 || !moved()) ? 0 : requestAnimationFrame(tick);
  }
  function wake() {
    if (!live || frame) return;
    var to = goal();
    if (to === now && (to === 0 || to === 1)) return;
    if (now <= 0 || now >= 1) measure();         // answers or sections above may have changed height since
    last = 0;
    frame = requestAnimationFrame(tick);
  }
  function setup() {
    live = !calm.matches;
    cancelAnimationFrame(frame); frame = 0;
    if (live) { build(); measure(); now = goal(); paint(); }
    else if (layer) { now = 1; paint(); }
  }
  setup();
  calm.addEventListener('change', setup);
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', function () { if (live) { measure(); now = goal(); paint(); } });

  // by keyboard: bring the section in fully, or put the cards back before he lands on one
  section.addEventListener('focusin', function (e) { if (live && goal() < 1 && e.target.matches(':focus-visible')) section.scrollIntoView(); });
  list.addEventListener('focusin', function (e) {
    if (!live || !goal() || !e.target.matches(':focus-visible')) return;
    window.scrollBy(0, -risen() - 2);
    e.target.closest('.card').scrollIntoView({ block: 'nearest' });
  });
})();
