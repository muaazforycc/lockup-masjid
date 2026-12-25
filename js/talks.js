// The talks: opens them, and circles the ones that match his vibe check.
// The picks arrive as an event inside this page. Nothing is stored or sent.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var section = document.querySelector('.talks'), board = section.querySelector('.board');
  var talks = Array.prototype.slice.call(section.querySelectorAll('.talk'));
  function button(talk) { return talk.querySelector('button'); }

  // ---- open and close ------------------------------------------------------
  function show(talk) {                          // opens this one, closes the rest
    talks.forEach(function (d) {
      d.classList.toggle('is-open', d === talk);
      button(d).setAttribute('aria-expanded', d === talk);
    });
  }
  talks.forEach(function (talk) {
    button(talk).addEventListener('click', function () {
      var before = talk.getBoundingClientRect().top;
      show(talk.classList.contains('is-open') ? null : talk);
      // a talk closing above would pull this one away from his finger
      var moved = talk.getBoundingClientRect().top - before;
      if (Math.abs(moved) > 1) window.scrollBy(0, moved);
    });
  });

  // ---- red marker circles --------------------------------------------------
  function ring(talk) {
    var ink = talk.querySelector('.talk__name'), x = 0, y = 0, el = ink, top = talk.querySelector('.talk__top');
    while (el && el !== top) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    // a squarish hand-drawn loop that stays clear of the letters and overshoots its start
    var l = x - 9, r = x + ink.offsetWidth + 12, t = y - 6, b = y + ink.offsetHeight + 6;
    var w = r - l, h = b - t, cx = Math.min(w * 0.3, h * 0.55), cy = h * 0.14;
    function p() { return Array.prototype.map.call(arguments, function (n) { return n.toFixed(1); }).join(' '); }
    talk.querySelector('.talk__ring path').setAttribute('d',
      'M' + p(l + w * 0.24, t + 5) +
      'C' + p(l + w * 0.5, t - 4, r - 3, t - 7, r + 1, t + Math.min(h * 0.4, 34)) +
      'C' + p(r + 5, b - cy, r - cx * 0.3, b + 1, l + w * 0.55, b + 1) +
      'C' + p(l + cx * 0.4, b + 3, l - 3, b - cy * 0.6, l - 2, t + h * 0.52) +
      'C' + p(l - 3, t + cy, l + cx * 0.3, t - 1, l + w * 0.42, t - 6));
  }
  function rings() { talks.forEach(function (d) { if (d.classList.contains('is-pick')) ring(d); }); }

  var last = '';
  document.addEventListener('vibe:picks', function (e) {
    var picks = talks.filter(function (d) { return e.detail.indexOf(d.getAttribute('data-topic')) > -1; });
    var key = picks.map(function (d) { return d.getAttribute('data-topic'); }).join();
    if (key === last) return;
    last = key;
    talks.forEach(function (d) {
      var on = picks.indexOf(d) > -1, label = d.querySelector('.talk__pick');
      d.classList.toggle('is-pick', on);
      label.hidden = !on;
      if (on) button(d).setAttribute('aria-describedby', label.id);
      else button(d).removeAttribute('aria-describedby');
    });
    show(picks[0] || null);
    rings();
  });
  window.addEventListener('resize', rings);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rings);

  // ---- arrival -------------------------------------------------------------
  show(null);
  if (!window.IntersectionObserver || calm.matches) {
    board.classList.add('is-in');
    talks.forEach(function (d) { d.classList.add('is-in'); });
    return;
  }
  section.classList.add('is-live');
  var next = 0;                                  // when the next talk may appear
  function arrive(entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      landing.unobserve(e.target);
      serving.unobserve(e.target);
      var now = performance.now();
      if (e.target === board) {
        next = now + 480;
        talks.forEach(function (d) { serving.observe(d); });
      } else {
        next = Math.max(now, next);
        e.target.style.setProperty('--d', ((next - now) / 1000).toFixed(3) + 's');
        next += 110;
      }
      e.target.classList.add('is-in');
    });
  }
  var landing = new IntersectionObserver(arrive, { rootMargin: '0px 0px -22% 0px' });
  var serving = new IntersectionObserver(arrive);
  landing.observe(board);
})();
