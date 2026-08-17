/* =========================================================================
   hero-lottie.js — plays the landing hero illustration.
   lottie-web (js/vendor/lottie.min.js) is used only here. Quiz scoring,
   validation, timer, and the results canvas stay vanilla.
   Animation source: assets/lottie/hero.json (vendored from lottie.host).
   ========================================================================= */
document.addEventListener('DOMContentLoaded', function () {
  var mount = document.getElementById('hero-lottie');
  if (!mount || typeof lottie === 'undefined') return;

  var anim = lottie.loadAnimation({
    container: mount,
    renderer: 'svg',
    loop: true,
    autoplay: true,
    path: 'assets/lottie/hero.json'
  });

  /* Pause the loop when the user prefers reduced motion. */
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    anim.goToAndStop(0, true);
  }
});
