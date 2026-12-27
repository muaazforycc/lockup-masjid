// Information for Parents: the letter slides up gently and settles. Tied to the scroll, so it also
// plays backwards. No tilt, no fade, nothing pinned: the text is readable the whole time.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var section = document.querySelector('.parents'), letter = section.querySelector('.letter');
  var now = -1, frame = 0, last = 0;
  function goal() { var h = window.innerHeight; return Math.min(1, Math.max(0, (h - section.getBoundingClientRect().top) / (h * 0.7))); }
  function paint() {
    var left = Math.pow(1 - now, 3);
    letter.style.transform = left > 0.0005 ? 'translateY(' + (left * 90).toFixed(1) + 'px)' : '';
  }
  function step(time) {
    var dt = Math.min(50, time - last || 16), to = goal();
    last = time;
    if (Math.abs(to - now) > 0.7) now = to;      // jumped there
    now += (to - now) * (1 - Math.exp(-dt / 90));
    if (Math.abs(to - now) < 0.001) now = to;
    paint();
    frame = now === to ? 0 : requestAnimationFrame(step);
  }
  function wake() { if (!calm.matches && !frame && goal() !== now) { last = 0; frame = requestAnimationFrame(step); } }
  function setup() {
    cancelAnimationFrame(frame); frame = 0;
    now = calm.matches ? 1 : goal();
    paint();
  }
  setup();
  calm.addEventListener('change', setup);
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', setup);
})();
