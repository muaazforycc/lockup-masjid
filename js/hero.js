// Plays the hero's opening once per visit. The finished hero is plain CSS, so if this
// file never runs the page head removes the "opening" class by itself.
document.addEventListener('touchstart', function () {}, { passive: true });      // lets iPhones show the button being pressed
// Artwork further down the page loads once the top is drawn, he starts scrolling, or 4 seconds pass.
(function () {
  var root = document.documentElement, go = function () { root.classList.remove('later'); };
  var top = Array.prototype.map.call(document.querySelectorAll('.title__art, .lock img, .hero__masjid'), function (i) {
    return i.complete ? 0 : new Promise(function (done) { i.addEventListener('load', done); i.addEventListener('error', done); });
  });
  Promise.all(top).then(go);
  setTimeout(go, 4000);
  window.addEventListener('scroll', go, { once: true, passive: true });
})();
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('opening')) return;
  var events = ['pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'], over = false;
  function finish() {
    if (over) return;
    over = true;
    root.classList.remove('opening', 'is-go');
    events.forEach(function (n) { window.removeEventListener(n, finish, true); });
  }
  try { sessionStorage.setItem('opened', '1'); } catch (e) {}
  if (window.scrollY > 4) return finish();
  events.forEach(function (n) { window.addEventListener(n, finish, { capture: true, passive: true }); });

  // start once the lettering, padlock and masjid can all be drawn, or after a second at most
  var ready = Array.prototype.map.call(document.querySelectorAll('.title__art, .lock img, .hero__masjid'), function (i) { return i.decode ? i.decode().catch(function () {}) : 0; });
  if (document.fonts && document.fonts.load) ready.push(document.fonts.load('700 20px Unbounded').catch(function () {}));
  Promise.race([Promise.all(ready), new Promise(function (go) { setTimeout(go, 1000); })]).then(function () {
    if (over) return;
    root.classList.add('is-go');
    setTimeout(finish, 1950);
  });
})();
