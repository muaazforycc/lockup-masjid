// Registration: loads the Tally form, tears the ticket off the FAQ sheet, and stamps LOCKED IN
// when Tally says the form was submitted. Nothing he types is read, stored or logged here.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var section = document.querySelector('.reg'), ticket = section.querySelector('.ticket');
  var frame = section.querySelector('iframe[data-tally-src]');

  // ---- the form --------------------------------------------------------------
  // The frame gets its address straight away, so it appears even if Tally's script never loads.
  // The script then keeps the frame as tall as the form.
  var asked = false;
  function load() {
    if (asked) return;
    asked = true;
    frame.loading = 'eager';
    frame.style.colorScheme = 'light';
    frame.src = frame.getAttribute('data-tally-src');
    frame.removeAttribute('data-tally-src');     // tells Tally's script this one is already loading
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://tally.so/widgets/embed.js';
    script.onerror = function () { frame.height = 1500; };       // nothing can measure the form now, so leave it plenty of room
    document.head.appendChild(script);
  }
  // Quietly, once the page has settled. Sooner if he heads for the form.
  window.addEventListener('load', function () { setTimeout(load, 3200); });
  if (location.hash === '#register') load();
  if ('IntersectionObserver' in window) {
    var near = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { load(); near.disconnect(); } }, { rootMargin: '250% 0px' });
    near.observe(section);
  } else load();
  var skip = false;
  document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('a[href="#register"]')) load(); }, { passive: true });
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('a[href="#register"]')) return;
    load();
    skip = true;                                 // a button brought him here: no transition
    setTimeout(function () { skip = false; }, 400);
  });

  // ---- submitted -------------------------------------------------------------
  window.addEventListener('message', function (e) {
    if (e.origin !== 'https://tally.so' || typeof e.data !== 'string' || e.data.indexOf('Tally.FormSubmitted') < 0) return;
    var name;
    try { name = JSON.parse(e.data).event; } catch (err) { return; }
    if (name === 'Tally.FormSubmitted') lockIn();
  });
  function lockIn() {
    if (ticket.classList.contains('is-locked')) return;
    ticket.classList.add('is-locked');
    var mark = document.createElement('span');
    mark.textContent = 'LOCKED IN';
    ticket.querySelector('.ticket__stamp').appendChild(mark);
    if (!calm.matches && mark.animate) {
      mark.animate([
        { opacity: 0, transform: 'scale(2.2)', easing: 'cubic-bezier(.6,0,1,.6)' },
        { opacity: 1, transform: 'scale(.94)', offset: 0.7 },
        { opacity: 1, transform: 'none' }
      ], { duration: 320, delay: 250, fill: 'backwards' });
    }
    // Tally scrolls its thank-you message to the top; show the stamped stub above it as well
    setTimeout(function () {
      var top = ticket.getBoundingClientRect().top;
      if (top < 0) window.scrollBy({ top: top - 28, behavior: calm.matches ? 'auto' : 'smooth' });
    }, 700);
  }

  // ---- arrival ---------------------------------------------------------------
  var faq = document.querySelector('.faq'), sheet = faq.querySelector('.faq__sheet'), source = sheet.lastElementChild;
  var paper = ticket.querySelector('.ticket__paper'), tapes = ticket.querySelector('.ticket__tapes'), perf = ticket.querySelector('.ticket__perf');
  var prices = Array.prototype.slice.call(ticket.querySelectorAll('.prices div'));
  var row, rip, m, now = -1, tick0 = 0, last = 0, live = false, lastY = -1, torn = '';
  function part(v, a, b) { return Math.min(1, Math.max(0, (v - a) / (b - a))); }
  function both(t) { return t * t * (3 - 2 * t); }
  var DOWN = 0.5;                                // the ticket has landed

  function place(el, root) {
    var x = 0, y = 0;
    while (el && el !== root) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x: x, y: y };
  }
  function measure() {
    if (!row) {
      row = document.createElement('div'); row.className = 'ticket__row'; row.inert = true;
      rip = document.createElement('i'); rip.className = 'ticket__rip';
      paper.appendChild(row); paper.appendChild(rip);
    }
    row.innerHTML = '';                          // a picture of the last question, open or closed as it is now
    var copy = source.cloneNode(true);
    copy.querySelectorAll('[id],button').forEach(function (n) { n.removeAttribute('id'); n.removeAttribute('aria-controls'); n.tabIndex = -1; });
    copy.removeAttribute('style'); copy.firstElementChild.removeAttribute('style');
    row.appendChild(copy);
    var from = place(source, faq), left = place(sheet, faq), to = place(ticket, section);
    m = {
      dx: left.x - to.x, dy: faq.offsetTop + from.y - section.offsetTop - to.y,
      sx: sheet.offsetWidth / ticket.offsetWidth, h: source.offsetHeight, full: ticket.offsetHeight,
      tilt: parseFloat(getComputedStyle(paper).rotate) || 0.35
    };
    // what is left of the sheet: a perforated edge where the ticket was
    var w = sheet.offsetWidth, y = sheet.offsetHeight - m.h, n = Math.round(w / 9), pts = ['-20px -20px', (w + 20) + 'px -20px', (w + 20) + 'px ' + y + 'px'];
    for (var i = n; i >= 0; i--) pts.push((w * i / n).toFixed(1) + 'px ' + (y - (i % 2 ? 4 : 0)) + 'px');
    pts.push('-20px ' + y + 'px');
    torn = 'polygon(' + pts.join(',') + ')';
  }
  function goal() {
    var h = window.innerHeight;
    return Math.min(1, Math.max(0, (h * 0.9 - section.getBoundingClientRect().top) / (h * 0.68)));
  }
  function paint() {
    var v = now, busy = v > 0 && v < 1, moving = v > 0 && v < DOWN;
    row.style.display = rip.style.display = moving ? '' : 'none';
    ticket.classList.toggle('is-landing', moving);
    sheet.style.clipPath = v > 0.15 && busy ? torn : '';
    if (moving) {
      var line = part(v, 0.02, 0.15), pull = both(part(v, 0.15, 0.24)), fall = part(v, 0.22, 0.46), t = fall * fall * (1.6 - 0.6 * fall), left = 1 - t;
      var bump = Math.sin(part(v, 0.46, DOWN) * Math.PI) * 5;
      rip.style.clipPath = 'inset(-4px ' + (100 - line * 100).toFixed(1) + '% -4px 0)';
      rip.style.opacity = left.toFixed(2);
      row.style.opacity = (1 - part(t, 0.05, 0.5)).toFixed(2);
      perf.style.opacity = part(fall, 0.85, 1).toFixed(2);
      paper.style.visibility = '';
      paper.style.willChange = 'transform';
      paper.style.rotate = 'none';
      paper.style.transform = 'translate3d(' + (m.dx * left).toFixed(1) + 'px,' + (m.dy * left + pull * 7 * left - bump).toFixed(1) + 'px,0) rotate(' + (pull * 2.6 * left + m.tilt * t).toFixed(2) + 'deg) scaleX(' + (1 + (m.sx - 1) * left).toFixed(4) + ')';
      var shown = m.h + (Math.min(m.full, window.innerHeight * 1.3) - m.h) * t;
      paper.style.clipPath = 'inset(-10px -20px ' + Math.max(0, m.full - shown).toFixed(0) + 'px -20px)';
    } else { paper.style.cssText = v <= 0 ? 'visibility:hidden' : ''; perf.style.opacity = ''; }
    if (busy) tapes.style.setProperty('--stuck', part(v, 0.5, 0.58).toFixed(2)); else tapes.style.removeProperty('--stuck');
    tapes.style.visibility = v < 0.5 ? 'hidden' : '';
    prices.forEach(function (p, i) {
      var s = v < 1 ? part(v, 0.56 + i * 0.13, 0.7 + i * 0.13) : 1;
      p.style.opacity = s < 1 ? Math.min(1, s * 3) : '';
      p.style.transform = s < 1 ? 'scale(' + (s < 0.75 ? 1.9 - 0.94 * Math.pow(s / 0.75, 2) : 0.96 + 0.04 * (s - 0.75) / 0.25).toFixed(3) + ')' : '';
    });
  }
  function moved() { var y = window.scrollY, c = y !== lastY; lastY = y; return c; }
  function step(time) {
    var dt = Math.min(50, time - last || 16), to = goal();
    last = time;
    if (skip || Math.abs(to - now) > 0.7) now = to;
    now += (to - now) * (1 - Math.exp(-dt / 60));
    if (Math.abs(to - now) < 0.0015) now = to;
    paint();
    tick0 = now === to && (now === 0 || now === 1 || !moved()) ? 0 : requestAnimationFrame(step);
  }
  function wake() {
    if (!live || tick0) return;
    var to = goal();
    if (to === now && (to === 0 || to === 1)) return;
    if (now <= 0 || now >= 1) measure();
    last = 0;
    if (skip) { now = to; paint(); return; }
    tick0 = requestAnimationFrame(step);
  }
  function setup() {
    live = !calm.matches;
    cancelAnimationFrame(tick0); tick0 = 0;
    if (live) { measure(); now = goal(); paint(); }
    else if (row) { now = 1; paint(); }
  }
  setup();
  calm.addEventListener('change', setup);
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', function () { if (live) { measure(); now = goal(); paint(); } });
  section.addEventListener('focusin', function (e) { if (live && goal() < 1 && e.target.matches(':focus-visible')) section.scrollIntoView(); });
})();
