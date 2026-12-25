// The footer's arrival. Every step depends only on where things are on the screen, so it plays
// backwards too. Nothing is pinned, and it never reaches up over the form.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var foot = document.querySelector('.foot');
  var $ = function (s) { return foot.querySelector(s); };
  var tape = $('.foot__tape i'), one = $('.foot__one'), ring = $('.foot__count path'), two = $('.foot__two');
  var big = $('.foot__big'), end = $('.foot__last'), ground = $('.foot__masjid'), masjid = $('.foot__masjid img');
  var y = window.scrollY, frame = 0, last = 0;
  function part(v, a, b) { return Math.min(1, Math.max(0, (v - a) / (b - a))); }
  function out(t) { return 1 - Math.pow(1 - t, 3); }

  function paint() {
    var h = window.innerHeight, late = window.scrollY - y;
    // how far an element's top has come up the screen, 0 at the bottom edge and 1 at the top
    function up(el) { return (h - el.getBoundingClientRect().top - late) / h; }
    // at the very end of the page everything has arrived, however tall the screen is
    var done = part(document.documentElement.scrollHeight - h - y, 90, 0);
    function step(v, a, b) { return Math.max(part(v, a, b), done); }

    var t = step(up(foot), 0.02, 0.24);
    tape.style.transform = t < 1 ? 'translateX(' + (-101 * (1 - out(t))).toFixed(2) + '%)' : '';

    var a = up(one), b = up(big);
    var show = step(a, 0.12, 0.2), draw = step(a, 0.2, 0.34), next = step(a, 0.34, 0.42);
    one.style.opacity = show < 1 ? show.toFixed(2) : '';
    one.style.transform = show < 1 ? 'translateY(' + (14 * (1 - show)).toFixed(1) + 'px)' : '';
    ring.style.strokeDasharray = draw < 1 ? '1 1.1' : '';
    ring.style.strokeDashoffset = draw < 1 ? (1 - draw).toFixed(3) : '';
    ring.style.opacity = draw > 0 ? '' : 0;
    two.style.opacity = next < 1 ? next.toFixed(2) : '';

    var s = step(b, 0.32, 0.4), w = step(b, 0.42, 0.54);
    big.style.opacity = s < 1 ? Math.min(1, s * 3) : '';
    big.style.transform = s < 1 ? 'scale(' + (s < 0.75 ? 1.7 - 0.74 * Math.pow(s / 0.75, 2) : 0.96 + 0.04 * (s - 0.75) / 0.25).toFixed(3) + ')' : '';
    end.style.clipPath = w < 1 ? 'inset(-20% ' + (100 - 100 * w).toFixed(1) + '% -30% -5%)' : '';

    var rise = step(up(ground) * h / Math.min(ground.offsetHeight, h), 0.05, 0.72);
    masjid.style.transform = rise < 1 ? 'translateY(' + (105 * (1 - out(rise))).toFixed(2) + '%)' : '';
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
    if (foot.getBoundingClientRect().top > window.innerHeight * 1.5 && y === window.scrollY) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  }
  function setup() {
    cancelAnimationFrame(frame); frame = 0; y = window.scrollY;
    if (!calm.matches) return paint();
    [tape, one, ring, two, big, end, masjid].forEach(function (e) { e.removeAttribute('style'); });
  }
  setup();
  calm.addEventListener('change', setup);
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', setup);
  // the form above can grow or shrink, which moves the footer without any scrolling
  if ('ResizeObserver' in window) new ResizeObserver(function () { if (!frame && !calm.matches) { y = window.scrollY; paint(); } }).observe(document.querySelector('main'));
})();
