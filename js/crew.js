// The instructors: the prints leave the wall, gather in a stack, and are dealt out as cards.
// Tied to the scroll over about one screen, plays backwards, and never holds the page.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var section = document.querySelector('.crew'), wall = document.querySelector('.edition');
  var list = section.querySelector('.crew__cards'), title = section.querySelector('.crew__title'), line = section.querySelector('.crew__line');
  var cards = Array.prototype.slice.call(list.children);
  var prints = Array.prototype.slice.call(wall.querySelectorAll('.wall__photos .print'));
  var film = wall.querySelector('.print--video');
  function add(tag, name, parent) { var e = document.createElement(tag); e.className = name; e.setAttribute('aria-hidden', 'true'); parent.appendChild(e); return e; }
  function rattle(pad) {
    if (calm.matches || !pad.animate) return;
    pad.animate([0, -9, 8, -7, 6, -3, 2, 0].map(function (d) { return { transform: 'rotate(' + d + 'deg)' }; }), { duration: 420, easing: 'linear' });
  }

  // ---- taps -----------------------------------------------------------------
  cards.forEach(function (card) {
    add('i', 'card__shade', card);
    var button = card.querySelector('button'), pad = card.querySelector('.pad');
    button.addEventListener('click', function () {
      if (pad) return rattle(pad);
      button.setAttribute('aria-pressed', card.classList.toggle('is-on'));
    });
    if (card.hasAttribute('data-locked') && !calm.matches) add('div', 'card__cover', card).innerHTML = '<span class="pad"><i></i><i></i></span>';
  });
  var opened = false;
  function reveal() {                            // revealed guests: each padlock clicks open in turn
    if (opened) return;
    opened = true;
    list.querySelectorAll('.card__cover').forEach(function (c, i) {
      setTimeout(function () { rattle(c.firstChild); setTimeout(function () { c.classList.add('is-open'); }, 420); }, 300 + i * 350);
    });
  }

  // ---- red marker circle on the talks that match his vibe check ---------------
  // Arrives as an event inside this page. Nothing is stored or sent.
  function plain(t) { return t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  var titles = Array.prototype.map.call(document.querySelectorAll('.talk'), function (t) {
    return { topic: t.getAttribute('data-topic'), name: plain(t.querySelector('.talk__name').textContent) };
  });
  function topicOf(card) {
    var said = card.getAttribute('data-topic'), talk = card.querySelector('.card__talk');
    var text = talk && !card.classList.contains('card--guest') ? plain(talk.textContent) : '';
    if (said || !text) return text ? said : null;
    var hit = titles.filter(function (t) { return text.indexOf(t.name) > -1; })[0];
    return hit ? hit.topic : null;
  }
  document.addEventListener('vibe:picks', function (e) {
    cards.forEach(function (card) {
      var on = e.detail.indexOf(topicOf(card)) > -1, ring = card.querySelector('.card__ring'), button = card.querySelector('button');
      if (on && !ring) {
        card.insertAdjacentHTML('beforeend', '<svg class="card__ring" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M22 3C52 -2 92 -1 98 14C102 34 101 74 95 92C78 102 24 102 5 95C-2 78 -1 30 4 12C10 2 34 0 58 2"/></svg>');
        button.setAttribute('aria-description', 'From your vibe check');
      } else if (!on && ring) { ring.remove(); button.removeAttribute('aria-description'); }
    });
  });

  // ---- arrival --------------------------------------------------------------
  function part(v, a, b) { return Math.min(1, Math.max(0, (v - a) / (b - a))); }
  function out(t) { return 1 - Math.pow(1 - t, 3); }
  function both(t) { return t * t * (3 - 2 * t); }
  var SWAP = 0.44, messy = [-9, 6, -3, 11, -6, 3, -12, 8];
  var flight, flash, copies = [], now = -1, frame = 0, last = 0, flashed = false, live = false;

  function build() {
    if (flight) return;
    flight = add('div', 'flight', document.body);
    flash = add('div', 'flash', document.body);
    prints.forEach(function (p, i) {
      var c = p.querySelector('.print__in').cloneNode(true);
      var box = document.createElement('div');   // a picture of the print, not a second button
      box.className = 'print__in';
      box.innerHTML = c.innerHTML;
      box.style.setProperty('--tl', getComputedStyle(p).getPropertyValue('--tl'));
      box.querySelectorAll('img').forEach(function (m) { m.removeAttribute('loading'); m.alt = ''; });
      var hold = document.createElement('div');
      hold.className = p.className.replace(/\bis-\w+/g, '');
      hold.style.cssText = 'position:absolute;top:0;left:0;margin:0;rotate:none;animation:none;opacity:1;will-change:transform';
      box.style.position = 'relative';
      hold.appendChild(box);
      flight.appendChild(hold);
      copies.push({ el: hold, from: p, turn: messy[i % 8], i: i });
    });
    prints.forEach(function (p) { p.querySelectorAll('img').forEach(function (m) { m.loading = 'eager'; }); });
  }
  function place(el, root) {                     // position inside the section, ignoring tilts and animations
    var x = el.offsetWidth / 2, y = el.offsetHeight / 2;
    while (el && el !== root) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x: x, y: y };
  }
  function measure() {
    copies.forEach(function (c) {
      c.w = c.from.offsetWidth; c.h = c.from.offsetHeight;
      c.at = place(c.from, wall);
      c.tilt = parseFloat(getComputedStyle(c.from).getPropertyValue('--r')) || 0;
      c.el.style.width = c.w + 'px';
    });
    cards.forEach(function (c) { c._at = place(c, section); });
  }

  function goal() {
    var h = window.innerHeight;
    return Math.min(1, Math.max(0, (h - section.getBoundingClientRect().top) / (h * 0.94)));
  }
  function paint() {
    var v = now, w = document.documentElement.clientWidth, h = window.innerHeight;
    var wallBox = wall.getBoundingClientRect(), box = section.getBoundingClientRect();
    var busy = v > 0 && v < 1, big = cards[0].offsetWidth;
    var flying = v > 0 && v < SWAP + 0.03;

    if (flight) flight.style.visibility = flying ? 'visible' : '';
    if (v > 0) prints.concat(film).forEach(function (p) { p.classList.add('is-down'); });      // their first drop is over for good
    prints.forEach(function (p) { p.style.opacity = busy ? 0 : ''; });
    film.style.opacity = busy ? (1 - part(v, 0.03, 0.26)).toFixed(3) : '';
    document.dispatchEvent(new CustomEvent('wall:away', { detail: v > 0.05 }));
    if (flying) copies.forEach(function (c) {
      var t = both(part(v, 0.01 + c.i * 0.016, 0.3 + c.i * 0.016)), up = Math.sin(t * Math.PI);
      var x0 = wallBox.left + c.at.x, y0 = wallBox.top + c.at.y;
      var x = x0 + (w / 2 + (c.i % 3 - 1) * 9 - x0) * t, y = y0 + (h / 2 + (c.i % 4 - 1.5) * 7 - y0) * t - up * 26;
      var s = 1 + (big * 0.96 / c.w - 1) * t + up * 0.05;
      c.el.style.transform = 'translate3d(' + (x - c.w / 2).toFixed(1) + 'px,' + (y - c.h / 2).toFixed(1) + 'px,0) rotate(' + (c.tilt + (c.turn - c.tilt) * t).toFixed(2) + 'deg) scale(' + s.toFixed(3) + ')';
      c.el.style.opacity = (1 - part(v, SWAP, SWAP + 0.03)).toFixed(2);
    });

    cards.forEach(function (c, i) {
      if (!busy) { c.style.cssText = v >= 1 ? '' : 'opacity:0'; return; }
      var t = out(part(v, 0.47 + i * 0.055, 0.68 + i * 0.055)), left = 1 - t;
      var press = t > 0.9 ? 1 - 0.03 * Math.sin((t - 0.9) * 10 * Math.PI) : 1;
      c.style.opacity = part(v, SWAP - 0.02, SWAP).toFixed(2);
      c.style.zIndex = left > 0.02 ? 10 - i : '';
      c.style.transition = 'none';
      c.style.willChange = 'transform';
      c.style.transform = 'translate3d(' + ((w / 2 - box.left - c._at.x) * left).toFixed(1) + 'px,' + ((h / 2 - box.top - c._at.y) * left).toFixed(1) + 'px,0) rotate(' + (messy[i] * left + 24 * Math.sin(t * Math.PI) * (i % 2 ? 1 : -1) * 0.4).toFixed(2) + 'deg) scale(' + press.toFixed(3) + ')';
      c.style.setProperty('--stuck', part(v, 0.66 + i * 0.055, 0.7 + i * 0.055).toFixed(2));
    });

    var st = part(v, 0.8, 0.88);
    title.style.opacity = st < 1 ? Math.min(1, st * 3) : '';
    title.style.transform = st < 1 ? 'scale(' + (st < 0.75 ? 2 - 1.05 * Math.pow(st / 0.75, 2) : 0.95 + 0.05 * (st - 0.75) / 0.25).toFixed(3) + ')' : '';
    var wr = part(v, 0.87, 0.99);
    line.style.clipPath = wr < 1 ? 'inset(-20% ' + (100 - wr * 100).toFixed(1) + '% -30% 0)' : '';
    if (v >= 1) reveal();
  }
  function snapshot() {                          // one soft flash the first time only, so it can never strobe
    if (flashed || !flash.animate) return;
    flashed = true;
    flash.animate([{ opacity: 0 }, { opacity: 0.82, offset: 0.22, easing: 'ease-out' }, { opacity: 0 }], { duration: 480 });
  }

  function tick(time) {
    var dt = Math.min(50, time - last || 16), to = goal(), before = now;
    last = time;
    if (Math.abs(to - now) > 0.7) now = to;      // jumped there, don't replay it
    now += (to - now) * (1 - Math.exp(-dt / 60));
    if (Math.abs(to - now) < 0.0015) now = to;
    if (before > 0 && before < SWAP && now >= SWAP && now < 0.95) snapshot();
    paint();
    frame = now === to && (now === 0 || now === 1) ? 0 : now === to && !moved() ? 0 : requestAnimationFrame(tick);
  }
  var lastY = -1;
  function moved() { var y = window.scrollY, m = y !== lastY; lastY = y; return m; }
  function close() { return wall.getBoundingClientRect().top < window.innerHeight * 2.5; }
  function wake() {
    if (!live || frame) return;
    if (!flight && close()) { build(); measure(); }      // the photos are not fetched until he is getting near them
    var to = goal();
    if (to === now && (to === 0 || to === 1)) return;
    if (now <= 0 || now >= 1) measure();         // sections above may have opened or closed since
    last = 0;
    frame = requestAnimationFrame(tick);
  }
  function setup() {
    live = !calm.matches;
    cancelAnimationFrame(frame); frame = 0;
    if (live) { if (close()) build(); measure(); now = goal(); paint(); }
    else if (now >= 0) { now = 1; paint(); }
    else reveal();
  }
  setup();
  calm.addEventListener('change', setup);
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', function () { if (live) { measure(); now = goal(); paint(); } });
  // arriving by keyboard: bring the whole section in rather than a card in mid-air
  section.addEventListener('focusin', function (e) { if (live && goal() < 1 && e.target.matches(':focus-visible')) section.scrollIntoView(); });
})();
