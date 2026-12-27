// Event timeline: while the stage is pinned, scrolling down moves the cards sideways.
// The page keeps its own scroll; this only reads the position and never changes its speed.
(function () {
  var section = document.querySelector('.timeline'), run = section.querySelector('.timeline__run');
  var stage = section.querySelector('.timeline__stage'), track = section.querySelector('.timeline__track');
  var night = section.querySelector('.timeline__night');
  var stops = Array.prototype.slice.call(section.querySelectorAll('.stop'));
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)'), roomy = window.matchMedia('(min-height: 320px)');
  var DARKEST = 0.84;

  var live = false, frame = 0, wide = 0, travel = 0, length = 0, lefts = [], mids = [], at = [], drawn = null;
  function clamp(v) { return Math.min(1, Math.max(0, v)); }

  function measure() {
    var on = !calm.matches && roomy.matches;
    if (on !== live) {
      live = on;
      section.classList.toggle('is-live', on);
      stops.forEach(function (s) {
        s.classList.remove('is-in');
        if (on) s.tabIndex = 0; else s.removeAttribute('tabindex');
      });
      if (!on) { track.style.transform = ''; run.style.removeProperty('--run'); }
    }
    if (!live) return;
    wide = stage.clientWidth;
    travel = track.offsetWidth - wide;
    length = travel * (wide < 700 ? 0.62 : 0.85);            // page scroll needed; shorter on phones
    run.style.setProperty('--run', Math.round(length + stage.clientHeight * 0.18) + 'px');   // plus a beat on 08
    lefts = stops.map(function (s) { return s.offsetLeft; });
    mids = stops.map(function (s, i) { return lefts[i] + s.offsetWidth / 2; });
    at = mids.map(function (m) { return clamp((m - wide / 2) / travel); });     // progress with that card centred
    drawn = null;
  }

  function paint() {
    frame = 0;
    if (!live) return;
    var top = run.getBoundingClientRect().top, tall = stage.clientHeight;
    var p = clamp(-top / length), near = top < tall && top > -length - tall * 2;
    if (!near && drawn !== null && p === drawn) {
      if (top >= tall) stops.forEach(function (s) { s.classList.remove('is-in'); });
      return;
    }
    if (p !== drawn) {
      drawn = p;
      var x = p * travel, dark = p < at[4] ? p / at[4] : 1 - (p - at[4]) / (1 - at[4]);
      track.style.transform = 'translate3d(' + (-x).toFixed(1) + 'px,0,0)';
      night.style.opacity = (DARKEST * dark * dark * (3 - 2 * dark)).toFixed(3);
    }
    // cards slap on as they enter, one after the other
    var turn = 0;
    stops.forEach(function (s, i) {
      var left = lefts[i] - drawn * travel, has = s.classList.contains('is-in');
      if (!has && left < wide - 12 && top < tall * 0.62) {
        s.style.setProperty('--d', (turn++ * 0.09).toFixed(2) + 's');
        s.classList.add('is-in');
      } else if (has && (left > wide + 30 || top >= tall)) s.classList.remove('is-in');
    });
  }
  function wake() { if (!frame) frame = requestAnimationFrame(paint); }
  function again() { measure(); wake(); }

  // Tabbing to a card brings it to the middle
  section.addEventListener('focusin', function (e) {
    var i = stops.indexOf(e.target);
    if (!live || i < 0 || !e.target.matches(':focus-visible')) return;
    stage.scrollLeft = 0;
    window.scrollTo(0, window.pageYOffset + run.getBoundingClientRect().top + at[i] * length + 1);
  });

  again();
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', again);
  calm.addEventListener('change', again);
  roomy.addEventListener('change', again);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
  window.addEventListener('load', again);        // and once the images are in
  // and whenever the page changes height (the form resizes itself, answers open)
  if ('ResizeObserver' in window) new ResizeObserver(again).observe(document.querySelector('main'));
})();
