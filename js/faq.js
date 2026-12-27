// FAQs: one answer open at a time, and the arrival: the sheet slides up, its lines draw across and the
// questions stamp in. Tied to the scroll both ways, nothing is pinned, and it never reaches up over the form.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var section = document.querySelector('.faq');
  var sheet = section.querySelector('.faq__sheet'), title = section.querySelector('.faq__title');
  var rows = Array.prototype.slice.call(sheet.children);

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
  var y = window.scrollY, frame = 0, last = 0;
  function part(v, a, b) { return Math.min(1, Math.max(0, (v - a) / (b - a))); }
  function out(t) { return 1 - Math.pow(1 - t, 3); }
  function stamp(el, t, from) {
    el.style.opacity = t < 1 ? Math.min(1, t * 3).toFixed(2) : '';
    el.style.transform = t < 1 ? 'scale(' + (t < 0.75 ? from + (0.96 - from) * Math.pow(t / 0.75, 2) : 0.96 + 0.04 * (t - 0.75) / 0.25).toFixed(3) + ')' : '';
  }
  // how far something has come up the screen, 0 at the bottom edge and 1 at the top; down = px below the top of the section
  function up(down) { var h = window.innerHeight; return (h - section.getBoundingClientRect().top - (window.scrollY - y) - down) / h; }

  function paint() {
    var rise = 1 - out(part(up(0), 0, 0.5)), top = sheet.offsetTop;
    sheet.style.transform = rise > 0.001 ? 'translateY(' + (150 * rise).toFixed(1) + 'px)' : '';
    stamp(title, part(up(title.offsetTop), 0.14, 0.24), 2);
    rows.forEach(function (r) {
      var v = up(top + r.offsetTop), line = out(part(v, 0.08, 0.26));
      if (line < 1) r.style.setProperty('--l', line.toFixed(3)); else r.style.removeProperty('--l');
      stamp(r.firstElementChild, part(v, 0.14, 0.23), 1.12);
    });
  }
  function tick(time) {
    var dt = Math.min(50, time - last || 16), to = window.scrollY;
    last = time;
    if (Math.abs(to - y) > window.innerHeight * 0.7) y = to;      // jumped there
    y += (to - y) * (1 - Math.exp(-dt / 60));
    if (Math.abs(to - y) < 0.5) y = to;
    paint();
    frame = y === to ? 0 : requestAnimationFrame(tick);
  }
  function wake() {
    if (calm.matches || frame) return;
    var box = section.getBoundingClientRect(), h = window.innerHeight;
    if ((box.top > h * 1.5 || box.bottom < -h) && y === window.scrollY) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  }
  function setup() {
    cancelAnimationFrame(frame); frame = 0; y = window.scrollY;
    if (!calm.matches) return paint();
    [sheet, title].concat(rows, rows.map(function (r) { return r.firstElementChild; })).forEach(function (e) { e.removeAttribute('style'); });
  }
  setup();
  calm.addEventListener('change', setup);
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', setup);
  // the form above can grow or shrink, which moves this section without any scrolling
  if ('ResizeObserver' in window) new ResizeObserver(function () { if (!frame && !calm.matches) { y = window.scrollY; paint(); } }).observe(document.querySelector('main'));
  // by keyboard: bring the question up to where it has arrived
  sheet.addEventListener('focusin', function (e) {
    var row = e.target.closest('.faq__row');
    if (!calm.matches && row && e.target.matches(':focus-visible') && up(sheet.offsetTop + row.offsetTop) < 0.3) row.scrollIntoView({ block: 'center' });
  });
})();
