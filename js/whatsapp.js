// The floating WhatsApp button steps aside whenever it would sit on top of something he needs.
(function () {
  var chat = document.querySelector('.chat'), frame = 0, settle = 0;
  var KEEP = '.button, .details__son, .tray, .card__talk, .letter, .reg__title, .reg__line, .ticket, .reg__help, .faq__title, .faq__sheet, .foot__event, .foot__links, .foot__legal, .foot__copy';
  function look() {
    frame = 0;
    var gap = 8, w = chat.offsetWidth, style = getComputedStyle(chat);
    var right = document.documentElement.clientWidth - parseFloat(style.right), bottom = window.innerHeight - parseFloat(style.bottom);
    var hit = Array.prototype.some.call(document.querySelectorAll(KEEP), function (el) {
      var b = el.getBoundingClientRect();
      return b.width && b.left < right + gap && b.right > right - w - gap && b.top < bottom + gap && b.bottom > bottom - w - gap;
    });
    chat.classList.toggle('is-tucked', hit);
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(look);
    clearTimeout(settle);
    settle = setTimeout(look, 350);               // papers keep moving for a moment after the scroll stops
  }
  look();
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', wake);
  window.addEventListener('load', wake);
  if ('ResizeObserver' in window) new ResizeObserver(wake).observe(document.querySelector('main'));      // the form grows by itself
})();
