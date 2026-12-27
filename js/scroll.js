// Links the hero to Event Details. Everything is a function of scroll position,
// so it plays backwards when you scroll back up. The page itself always scrolls
// natively. Skipped entirely when the visitor asks for reduced motion.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  var main = $('main'), hero = $('.hero'), stage = $('.hero__stage');
  var masjid = $('.hero__masjid');
  var lock = $('.lock');
  var stamp = $('.stamp'), facts = all('.fact'), cta = $('.details__cta'), son = $('.details__son'), notes = all('.note');

  // Timeline, in screens of scrolling. COVER is when the tape hides everything
  // and the hero is swapped for Event Details (= --before in the stylesheet).
  var END = 1.5, COVER = 0.66;
  var OPEN = [0.05, 0.24], SNAP = [0.27, 0.31], TAPE = [0.32, 0.62], RIP = [0.69, 0.92];
  var STAMP = [0.88, 0.97], FACTS = 0.96, FACT_GAP = 0.075, FACT_LEN = 0.08, CTA = [1.24, 1.3];
  var NOTES = 1.27, NOTE_LEN = 0.07;

  var now = 0, frame = 0, last = 0, live = false, builtFor = '';
  var tapes, strips = [], halves = [];

  // Each note is revealed word by word, as if being written
  notes.forEach(function (n) {
    n.innerHTML = n.textContent.split(' ').map(function (w) { return '<i>' + w + '</i>'; }).join(' ');
  });
  var words = notes.map(function (n) { return Array.prototype.slice.call(n.children); });

  function part(a, b) { return Math.min(1, Math.max(0, (now - a) / (b - a))); }
  function out(t) { return 1 - Math.pow(1 - t, 3); }

  function target() {
    var range = hero.offsetHeight - stage.offsetHeight;
    return Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / range)) * END;
  }

  // ---- caution tape -------------------------------------------------------
  function build() {
    var w = window.innerWidth, h = Math.max(window.innerHeight, tapes ? tapes.offsetHeight : 0);
    if (builtFor === w + 'x' + h) return;
    builtFor = w + 'x' + h;
    if (!tapes) {
      tapes = document.createElement('div');
      tapes.className = 'tapes';
      tapes.setAttribute('aria-hidden', 'true');
      document.body.appendChild(tapes);
    }
    tapes.innerHTML = '';
    strips = []; halves = [];
    var n = w > h ? 8 : 7, step = (h + w * 0.18) / (n - 1), thick = Math.round(step * 1.5);
    var len = Math.round(Math.sqrt(w * w + h * h) * 1.25);
    var wobble = [-1.4, 0.9, -0.5, 1.5, -1, 0.6, -1.5, 1.1], order = [3, 6, 0, 5, 2, 7, 1, 4];
    function strip(y, angle, from, turn) {
      var d = document.createElement('div');
      d.className = 'tapes__strip';
      d.style.cssText = 'width:' + len + 'px;height:' + thick + 'px;margin:' + (-thick / 2) + 'px 0 0 ' + (-len / 2) + 'px;top:' + Math.round(y) + 'px;background-size:' + Math.round(thick * 54 / 84) + 'px ' + thick + 'px';
      tapes.appendChild(d);
      strips.push({ el: d, angle: angle, from: from, turn: turn, len: len });
    }
    for (var i = 0; i < n; i++) strip(h / 2 + (i - (n - 1) / 2) * step, -8 + wobble[i], i % 2 ? 1 : -1, order[i] / 10);
    strip(h * 0.3, 11, 1, 0.8);
    strip(h * 0.74, 9, -1, 0.9);

    // The same strips again as two halves with a ragged edge, ready to be ripped
    var edge = [], fibre = Math.max(5, w * 0.006);
    for (var k = 0; k <= 22; k++) edge.push([w * 0.5 + ((k * 37) % 11 - 5) * w * 0.0062 + (k % 2 ? 1 : -1) * w * 0.012, h * k / 22]);
    [-1, 1].forEach(function (side) {
      function shape(grow) {
        var pts = edge.map(function (p) { return (p[0] - side * grow).toFixed(1) + 'px ' + p[1].toFixed(1) + 'px'; });
        var far = side < 0 ? '-5px' : (w + 5) + 'px';
        return 'polygon(' + far + ' 0,' + pts.join(',') + ',' + far + ' ' + h + 'px)';
      }
      var half = document.createElement('div'), torn = document.createElement('div'), body = document.createElement('div');
      half.className = 'tapes__half';
      torn.className = 'tapes__torn';
      torn.style.clipPath = shape(fibre);
      body.style.clipPath = shape(0);
      strips.forEach(function (s) {
        var c = s.el.cloneNode();
        c.style.transform = 'rotate(' + s.angle + 'deg)';
        c.style.willChange = 'auto';
        body.appendChild(c);
      });
      half.appendChild(torn);
      half.appendChild(body);
      half.style.transformOrigin = side < 0 ? '0 100%' : '100% 100%';
      halves.push({ el: half, side: side });
    });
    halves.forEach(function (x) { tapes.appendChild(x.el); });
  }

  // ---- one frame ----------------------------------------------------------
  function paint() {
    var covered = now >= COVER;

    // Hero: a slow push in. The padlock lifts off the page a little, then slams back down
    masjid.style.setProperty('--zoom', (1 + 0.03 * part(0, COVER)).toFixed(4));
    var shut = Math.pow(part(SNAP[0], SNAP[1]), 2);
    lock.style.setProperty('--lift', (out(part(OPEN[0], OPEN[1])) * (1 - shut)).toFixed(3));
    stage.style.visibility = covered ? 'hidden' : '';

    // Tape shoots across, then rips
    var rip = part(RIP[0], RIP[1]), ripping = covered && now >= RIP[0] - 0.02 && rip < 1;
    var taping = now > TAPE[0] && rip < 1;
    tapes.style.visibility = taping ? 'visible' : '';
    var span = TAPE[1] - TAPE[0];
    strips.forEach(function (s) {
      var a = TAPE[0] + s.turn * span * 0.62, t = out(part(a, a + span * 0.42));
      s.el.style.visibility = ripping || !taping || t === 0 ? 'hidden' : 'visible';
      s.el.style.transform = 'rotate(' + s.angle + 'deg) translateX(' + (s.from * s.len * (1 - t)).toFixed(1) + 'px)';
    });
    var give = rip < 0.25 ? rip * 0.16 : 0.04 + 0.96 * Math.pow((rip - 0.25) / 0.75, 1.7);
    halves.forEach(function (x) {
      x.el.style.visibility = ripping ? 'visible' : 'hidden';
      x.el.style.transform = 'translate(' + (x.side * give * 66).toFixed(2) + '%,' + (give * 5).toFixed(2) + '%) rotate(' + (x.side * give * 9).toFixed(2) + 'deg)';
    });

    // Heading lands like a stamp
    var st = part(STAMP[0], STAMP[1]);
    stamp.style.opacity = st < 1 ? Math.min(1, st * 3) : '';
    stamp.style.transform = st < 1 ? 'scale(' + press(st, 2.1).toFixed(3) + ')' : '';

    // Papers slap on one by one
    facts.forEach(function (f, i) {
      var t = part(FACTS + i * FACT_GAP, FACTS + i * FACT_GAP + FACT_LEN);
      f.style.opacity = t < 1 ? Math.min(1, t * 4) : '';
      f.style.transform = t < 1 ? 'translateY(' + (-40 * (1 - t)).toFixed(1) + 'px) rotate(' + ((i % 2 ? -11 : 11) * (1 - t)).toFixed(2) + 'deg) scale(' + press(t, 1.45).toFixed(3) + ')' : '';
    });
    var b = part(CTA[0], CTA[1]);
    cta.style.opacity = son.style.opacity = b < 1 ? b : '';

    // Notes write themselves in
    words.forEach(function (ws, i) {
      var t = part(NOTES + i * NOTE_LEN, NOTES + (i + 1) * NOTE_LEN) * ws.length;
      ws.forEach(function (w, k) {
        var d = Math.min(1, Math.max(0, t - k));
        w.style.clipPath = d < 1 ? 'inset(-20% ' + (100 - 100 * d).toFixed(1) + '% -30% -10%)' : '';
      });
    });
    main.parentNode.classList.toggle('is-moving', now > 0 && now < END);
  }
  // Falls fast, presses in slightly too far, settles
  function press(t, from) {
    return t < 0.75 ? from + (0.95 - from) * Math.pow(t / 0.75, 2) : 0.95 + 0.05 * (t - 0.75) / 0.25;
  }
  function shake() {
    if (!stage.animate) return;
    stage.animate([0, -7, 6, -4, 3, -1, 0].map(function (d, i) {
      return { transform: 'translate(' + d + 'px,' + (i % 2 ? -d * 0.6 : d * 0.5) + 'px)' };
    }), { duration: 300, easing: 'linear' });
  }

  // ---- loop: follow the scroll closely, with a touch of smoothing ----------
  function tick(time) {
    var dt = Math.min(50, time - last || 16), goal = target(), before = now;
    last = time;
    if (Math.abs(goal - now) > 0.45) now = goal - (goal > now ? 0.45 : -0.45);
    now += (goal - now) * (1 - Math.exp(-dt / 70));
    if (Math.abs(goal - now) < 0.0015) now = goal;
    if (before < SNAP[1] && now >= SNAP[1] && now < TAPE[1]) shake();
    paint();
    frame = now === goal ? 0 : requestAnimationFrame(tick);
  }
  function wake() {
    if (live && !frame) { last = 0; frame = requestAnimationFrame(tick); }
  }
  function setup() {
    live = !calm.matches;
    main.classList.toggle('is-live', live);
    cancelAnimationFrame(frame); frame = 0;
    if (live) { build(); now = target(); paint(); }
    else if (tapes) { now = 0; paint(); now = END; paint(); stage.style.visibility = ''; }
  }

  setup();
  calm.addEventListener('change', setup);
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', function () { if (live) { build(); wake(); } });
})();
