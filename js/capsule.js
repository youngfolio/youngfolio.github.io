/* V4: CSS owns time and gravity; JS only removes the decorative layer. */
(function () {
  var layer = document.querySelector('.v2-fall');
  var about = document.getElementById('about');
  if (!layer || !about) return;
  var ended = false;
  function stop() {
    if (ended) return;
    ended = true;
    layer.classList.add('is-ended');
    window.removeEventListener('scroll', boundary);
    window.removeEventListener('resize', boundary);
  }
  function boundary() {
    if (about.getBoundingClientRect().bottom <= window.innerHeight * .2) stop();
  }
  window.addEventListener('scroll', boundary, {passive:true});
  window.addEventListener('resize', boundary, {passive:true});
  boundary();
  var pills = layer.querySelectorAll('.v2-pill');
  var count = 0;
  layer.addEventListener('animationend', function (event) {
    if (event.animationName !== 'v3-pill-fall') return;
    if (++count >= pills.length) stop();
  });
  // If animationend fired before JS loaded, CSS still leaves all pills offscreen.
  setTimeout(stop, 4200);
})();
