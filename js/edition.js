// The Last Edition: drops the prints on the wall, opens them, and runs the highlights video.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var section = document.querySelector('.edition');
  var prints = Array.prototype.slice.call(section.querySelectorAll('.print'));

  // ---- prints drop on one by one, 80ms apart, once ---------------------------
  if (window.IntersectionObserver && !calm.matches) {
    section.classList.add('is-live');
    var next = 0;
    var arrive = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        arrive.unobserve(e.target);
        var now = performance.now();
        next = Math.max(now, next);
        e.target.style.setProperty('--d', ((next - now) / 1000).toFixed(3) + 's');
        next += 80;
        e.target.classList.add('is-in');
      });
    }, { threshold: 0.12 });
    prints.forEach(function (p) { arrive.observe(p); });
  }

  // ---- video: plays with sound while on screen ---------------------------------
  // Browsers refuse sound until the visitor has tapped or pressed a key somewhere on the page.
  // If that hasn't happened yet it starts silent, and the sound comes on with his first tap.
  var video = section.querySelector('video'), onScreen = false, away = false;
  var waiting = false;                           // silent only because the browser insisted
  var quiet = false;                             // silent because he muted it himself
  function silence(on) { waiting = on; video.muted = on; }
  function play() {
    if (!quiet) silence(false);
    var p = video.play();
    if (p) p.catch(function (e) {
      if (e.name !== 'NotAllowedError' || quiet) return;
      silence(true);
      p = video.play();
      if (p) p.catch(function () {});
    });
  }
  video.addEventListener('volumechange', function () {
    if (video.muted !== waiting) waiting = false;
    quiet = video.muted && !waiting;
  });
  function unlock(e) {
    if (!waiting || !onScreen || away || e.target === video) return;
    silence(false);
    var p = video.play();
    if (p) p.catch(function () { silence(true); video.play(); });
  }
  ['click', 'keydown', 'touchend'].forEach(function (n) { document.addEventListener(n, unlock, true); });
  function update() {
    if (!onScreen || away) video.pause();
    else if (!calm.matches) play();
  }
  function dress() { video.poster = video.getAttribute('data-poster'); }     // its still picture, fetched when he is getting close
  if (window.IntersectionObserver) {
    var near = new IntersectionObserver(function (entries) { if (entries.some(function (e) { return e.isIntersecting; })) { near.disconnect(); dress(); } }, { rootMargin: '1500px 0px' });
    near.observe(video);
  } else dress();
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (entries) { onScreen = entries[entries.length - 1].isIntersecting; update(); }, { threshold: 0.25 }).observe(video);
  }
  // js/crew.js says when the prints are being lifted off the wall
  document.addEventListener('wall:away', function (e) { if (away !== e.detail) { away = e.detail; update(); } });

  // ---- pick a print up --------------------------------------------------------
  var viewer = section.querySelector('.viewer'), card = viewer.querySelector('.viewer__print');
  var photo = viewer.querySelector('.viewer__photo'), note = viewer.querySelector('.viewer__note'), from = null;

  function flight() {                            // from its place on the wall to the middle, and back
    var a = from.getBoundingClientRect(), b = card.getBoundingClientRect();
    var tilt = getComputedStyle(from.parentNode).getPropertyValue('--r') || '0deg';
    return 'translate(' + (a.left + a.width / 2 - b.left - b.width / 2) + 'px,' + (a.top + a.height / 2 - b.top - b.height / 2) + 'px) scale(' + (a.width / b.width) + ') rotate(' + tilt + ')';
  }
  function open(button) {
    var small = button.querySelector('img');
    from = button;
    photo.width = small.getAttribute('width');
    photo.height = small.getAttribute('height');
    photo.alt = small.alt;
    photo.src = small.currentSrc || small.src;   // already loaded; the sharp one replaces it
    var sharp = new Image();
    sharp.onload = function () { if (from === button) photo.src = sharp.src; };
    sharp.src = button.getAttribute('data-full');
    photo.style.filter = button.parentNode.classList.contains('print--7') ? 'brightness(1.3)' : '';
    note.textContent = button.querySelector('.print__note').textContent;
    card.style.setProperty('--shape', small.getAttribute('width') / small.getAttribute('height'));
    var bar = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.overflow = 'hidden';
    if (bar) document.documentElement.style.paddingRight = bar + 'px';
    viewer.showModal();
    if (calm.matches || !card.animate) return;
    button.parentNode.classList.add('is-out');
    card.animate([{ transform: flight() }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)' });
    if (!window.matchMedia('(hover: hover)').matches) photo.animate([{ filter: 'grayscale(1)' }, { filter: photo.style.filter || 'grayscale(0)' }], { duration: 420, easing: 'ease-in' });
  }
  var closing = false;
  function close() {
    if (!viewer.open || closing) return;
    if (calm.matches || !card.animate) return viewer.close();
    closing = true;
    photo.animate([{ filter: 'grayscale(0)' }, { filter: 'grayscale(1)' }], { duration: 200, fill: 'forwards' }).finished.then(function (a) { a.cancel(); });
    card.animate([{ transform: 'none' }, { transform: flight() }], { duration: 220, easing: 'cubic-bezier(.5,0,.8,.6)' }).onfinish = function () { closing = false; viewer.close(); };
  }
  viewer.addEventListener('close', function () {
    document.documentElement.style.overflow = document.documentElement.style.paddingRight = '';
    if (from) { from.parentNode.classList.remove('is-out'); from.focus({ preventScroll: true }); }
    from = null;
  });
  viewer.addEventListener('cancel', function (e) { e.preventDefault(); close(); });          // Esc
  viewer.addEventListener('click', function (e) { if (!e.target.closest('.viewer__print') || e.target.closest('.viewer__close')) close(); });
  section.querySelectorAll('button.print__in').forEach(function (b) { b.addEventListener('click', function () { open(b); }); });
})();
