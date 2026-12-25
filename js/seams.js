// The joins between sections. Tied to the scroll, so they also play backwards; nothing is pinned.
//   vibe check > the talks:     a steel chain pulls tight across the page, then snaps
//   the talks > event timeline: caution tape shoots across from both sides, then rips
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var chain = document.querySelector('.seam--chain'), tape = document.querySelector('.seam--tape');
  function part(v, a, b) { return Math.min(1, Math.max(0, (v - a) / (b - a))); }
  function out(t) { return 1 - Math.pow(1 - t, 3); }
  function el(tag, name, parent) { var e = document.createElement(tag); e.className = name; parent.appendChild(e); return e; }

  var cView = el('div', 'seam__view', chain), left = el('div', 'seam__half', cView), right = el('div', 'seam__half', cView);
  var tView = el('div', 'seam__view', tape), strips = [0, 1].map(function () {
    var s = el('div', 'seam__strip', tView); return [el('b', '', s), el('b', '', s)];
  });

  var linked = 0;
  function links() {                             // enough links to reach both edges
    var h = left.offsetHeight, step = h * 0.945, half = cView.offsetWidth / 2;
    var n = Math.ceil(half / step) + 1;
    if (half === linked) return;
    linked = half;
    left.textContent = right.textContent = '';
    if (n % 2) n++;
    for (var i = 0; i < n; i++) {
      var a = el('i', i === 0 ? 'first' : i % 2 ? 'odd' : '', left);
      a.style.left = (half - (n - i) * step - h * 0.5) + 'px';
      var b = el('i', i === 0 ? 'first' : i % 2 ? 'odd' : '', right);
      b.style.left = (i * step - h * 0.5) + 'px';
    }
  }

  function paintChain(v) {                       // v: 0 when the join enters at the bottom, 1 at the top
    var pull = out(part(v, 0.06, 0.34)), snap = part(v, 0.46, 0.8), fly = out(snap), drop = snap * snap;
    cView.style.visibility = pull > 0 && snap < 1 ? 'visible' : 'hidden';
    var x = -104 * 2 * (1 - pull);               // the whole chain is drawn in from the left
    var sway = (1 - pull) * 3;
    left.style.transform = 'translate3d(' + (x - 112 * fly).toFixed(2) + '%,' + (drop * 90).toFixed(1) + 'px,0) rotate(' + (13 * fly - sway).toFixed(2) + 'deg)';
    right.style.transform = 'translate3d(' + (x + 112 * fly).toFixed(2) + '%,' + (drop * 90).toFixed(1) + 'px,0) rotate(' + (-13 * fly - sway).toFixed(2) + 'deg)';
  }
  function paintTape(v) {
    var rip = part(v, 0.5, 0.84), go = rip * rip * (3 - 2 * rip);
    var shoot = [out(part(v, 0.06, 0.28)), out(part(v, 0.14, 0.36))];
    tView.style.visibility = v > 0.06 && rip < 1 ? 'visible' : 'hidden';
    strips.forEach(function (s, i) {
      var x = (i ? 104 : -104) * (1 - shoot[i]), lag = i ? 0.9 : 1;
      s[0].style.transform = 'translate3d(' + (x - 62 * go * lag).toFixed(2) + '%,0,0) rotate(' + (-5 * go).toFixed(2) + 'deg)';
      s[1].style.transform = 'translate3d(' + (x + 62 * go * lag).toFixed(2) + '%,0,0) rotate(' + (5 * go).toFixed(2) + 'deg)';
    });
  }

  var frame = 0, was = [null, null];
  function paint() {
    frame = 0;
    if (calm.matches) return;
    var h = window.innerHeight;
    [[chain, paintChain], [tape, paintTape]].forEach(function (s, i) {
      var v = Math.min(1, Math.max(0, 1 - s[0].getBoundingClientRect().top / h));
      if (v === was[i]) return;
      was[i] = v;
      s[1](v);
    });
  }
  function wake() { if (!frame) frame = requestAnimationFrame(paint); }
  function again() { if (!calm.matches) links(); was = [null, null]; wake(); }
  again();
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', again);
  calm.addEventListener('change', again);
})();
