// Vibe check. Everything happens on this page: no storage, no tracking, no requests.
(function () {
  var LEVELS = [
    { upTo: 0, level: 'Suspicious', line: 'Zero? Okay. Read it again.' },
    { upTo: 2, level: 'Slightly cooked', line: 'It starts small.' },
    { upTo: 5, level: 'Cooked', line: 'You already knew that, though.' },
    { upTo: 8, level: 'Deep fried', line: "At least you're honest." }
  ];
  var TOPICS = [
    ['dopamine', 'The Dopamine Trap'],
    ['desires', 'Slavery to Sexual Desires'],
    ['validation', 'Addiction of Validation'],
    ['obsession', 'Emotional Obsession']
  ];

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var section = document.querySelector('.vibe'), form = section.querySelector('form');
  var boxes = Array.prototype.slice.call(form.querySelectorAll('input'));
  var links = Array.prototype.slice.call(form.querySelectorAll('.chain i'));
  var chain = form.querySelector('.chain'), meter = form.querySelector('.meter');
  var result = form.querySelector('.result'), actions = form.querySelector('.vibe__actions');

  function ticked() { return boxes.filter(function (b) { return b.checked; }); }
  function animate(el, frames, ms, easing) {
    if (el.animate && !calm.matches) el.animate(frames, { duration: ms, easing: easing || 'linear' });
  }

  // ---- taps ----------------------------------------------------------------
  var shown = 0;
  function count() {
    var n = ticked().length;
    links.forEach(function (l, i) { l.classList.toggle('is-on', i < n); });
    meter.style.setProperty('--n', n);
    meter.setAttribute('aria-valuenow', n);
    if (n > shown) animate(chain, [0, 0, 3, -2, 1, 0].map(function (y) { return { transform: 'translateY(' + y + 'px)' }; }), 380);
    shown = n;
  }
  // Tells the talks section further down this page which topics he picked.
  var checked = false;
  function share() {
    var topics = checked ? ticked().map(function (b) { return b.getAttribute('data-topic'); }) : [];
    document.dispatchEvent(new CustomEvent('vibe:picks', { detail: topics }));
  }
  form.addEventListener('change', function () {
    count();
    result.textContent = '';                     // answers changed, so check again
    actions.classList.remove('is-done');
    share();
  });
  form.querySelector('.vibe__reset').addEventListener('click', function () {
    form.reset();
    count();
    result.textContent = '';
    checked = false;
    actions.classList.remove('is-done');
    share();
    var top = form.querySelector('.sheet').getBoundingClientRect().top;
    if (top < 0) window.scrollTo({ top: window.pageYOffset + top - 24, behavior: calm.matches ? 'auto' : 'smooth' });
  });

  // ---- result --------------------------------------------------------------
  function add(tag, name, text, parent) {
    var el = document.createElement(tag);
    if (name) el.className = name;
    if (text) el.textContent = text;
    (parent || result).appendChild(el);
    return el;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    checked = true;
    actions.classList.add('is-done');
    share();
    var on = ticked(), hit = LEVELS.filter(function (l) { return on.length <= l.upTo; })[0];
    result.textContent = '';
    var stamp = add('p', 'result__level', hit.level);
    add('p', 'result__line', hit.line);
    if (on.length) {
      add('p', 'result__talk', 'Your talk:');
      var list = add('ul', 'result__topics');
      list.setAttribute('role', 'list');
      TOPICS.forEach(function (t) {
        if (on.some(function (b) { return b.getAttribute('data-topic') === t[0]; })) add('li', '', t[1], list);
      });
    }
    add('a', 'button button--red', 'I need this night').href = '#register';

    animate(stamp, [
      { opacity: 0, transform: 'scale(2.2)', easing: 'cubic-bezier(.6,0,1,.6)' },
      { opacity: 1, transform: 'scale(.94)', offset: 0.7 },
      { opacity: 1, transform: 'none' }
    ], 320);
    var box = result.getBoundingClientRect();
    if (box.bottom > window.innerHeight || box.top < 0) {
      var y = window.pageYOffset + Math.min(box.top - 24, box.bottom + 24 - window.innerHeight);
      window.scrollTo({ top: y, behavior: calm.matches ? 'auto' : 'smooth' });
    }
  });

  // ---- arrival: tape shoots across, the heading stamps, the sheet slaps down.
  // Tied to scroll like the first transition, so it also plays backwards.
  var tapes = section.querySelectorAll('.vibe__tape i');
  var title = section.querySelector('.vibe__title'), sheet = section.querySelector('.sheet');
  var frame = 0, spots = null;
  function part(v, a, b) { return Math.min(1, Math.max(0, (v - a) / (b - a))); }
  function press(t, from) { return t < 0.75 ? from + (0.96 - from) * Math.pow(t / 0.75, 2) : 0.96 + 0.04 * (t - 0.75) / 0.25; }
  function measure() {
    var top = section.getBoundingClientRect().top, form0 = form.offsetTop;
    spots = { title: form0 + title.offsetTop, sheet: form0 + sheet.offsetTop };
    return top;
  }
  function land(el, t, from, turn) {
    el.style.opacity = t < 1 ? Math.min(1, t * 3.5) : '';
    el.style.transform = t < 1 ? 'rotate(' + (turn * (1 - t)).toFixed(2) + 'deg) scale(' + press(t, from).toFixed(3) + ')' : '';
  }
  function paint() {
    frame = 0;
    if (calm.matches) {
      [tapes[0], tapes[1]].forEach(function (t) { t.style.removeProperty('--x'); });
      land(title, 1); land(sheet, 1);
      section.classList.remove('is-waiting');
      return;
    }
    if (!spots) measure();
    var h = window.innerHeight, up = h - section.getBoundingClientRect().top;   // px of the section on screen
    var a = 1 - Math.pow(1 - part(up, 20, h * 0.3), 3), b = 1 - Math.pow(1 - part(up, h * 0.08, h * 0.38), 3);
    tapes[0].style.setProperty('--x', (-104 * (1 - a)).toFixed(2) + '%');
    tapes[1].style.setProperty('--x', (104 * (1 - b)).toFixed(2) + '%');
    land(title, part(up, spots.title + h * 0.14, spots.title + h * 0.32), 1.7, 0);
    land(sheet, part(up, spots.sheet + h * 0.12, spots.sheet + h * 0.3), 1.25, 7);
    section.classList.toggle('is-waiting', up < spots.sheet + h * 0.32);   // phones: tray slides up after the list
  }
  function wake() { if (!frame) frame = requestAnimationFrame(paint); }

  form.reset();
  count();
  paint();
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', function () { spots = null; wake(); });
  calm.addEventListener('change', wake);
})();
