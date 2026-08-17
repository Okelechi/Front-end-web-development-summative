/* =========================================================================
   nav.js — shared chrome behaviour, loaded on every page.
   Responsibilities:
     1. Inject the Alchemineer seal SVG into any element flagged with
        [data-alchemineer-logo] (keeps the same inline-SVG markup out of
        every single HTML file, while still allowing CSS to animate it).
     2. Toggle the mobile nav drawer.
     3. Mark the current page's nav link with aria-current="page".
   ========================================================================= */

/* The seal is built from three layered SVG groups so CSS can spin the
   outer ring one way and the inner ring the other (see .seal-spin /
   .seal-spin-rev in style.css) — that counter-rotation is the "signature"
   visual moment referenced in the design brief. */
function alchemineerSealMarkup() {
  return `
  <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Alchemineer seal">
    <defs>
      <radialGradient id="sealGlow" cx="50%" cy="50%" r="60%">
        <stop offset="0%" stop-color="#2F6BFF" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#2F6BFF" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="56" fill="url(#sealGlow)"/>
    <g class="seal-spin">
      <circle cx="60" cy="60" r="52" fill="none" stroke="#2F6BFF" stroke-width="1.1" stroke-dasharray="2 6"/>
      <circle cx="60" cy="60" r="44" fill="none" stroke="#4C82FF" stroke-width="1" opacity=".7"/>
    </g>
    <g class="seal-spin-rev">
      <path d="M60 22 L60 32 M60 88 L60 98 M22 60 L32 60 M88 60 L98 60" stroke="#1F9D7A" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M35 35 L42 42 M78 78 L85 85 M85 35 L78 42 M42 78 L35 85" stroke="#1F9D7A" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>
      <polygon points="60,30 84,72 36,72" fill="none" stroke="#4F7CFF" stroke-width="1.3"/>
    </g>
    <g class="seal-pulse">
      <rect x="50" y="50" width="20" height="20" rx="3" fill="#F7F4EC" stroke="#2F6BFF" stroke-width="1.5"/>
      <circle cx="60" cy="60" r="4" fill="#2F6BFF"/>
    </g>
  </svg>`;
}

document.addEventListener('DOMContentLoaded', function () {
  // 1. Inject every logo placeholder found on the page
  document.querySelectorAll('[data-alchemineer-logo]').forEach(function (el) {
    el.innerHTML = alchemineerSealMarkup();
  });

  // 2. Mobile nav toggle — flips aria-expanded + a visibility class
  var toggle = document.querySelector('.nav-toggle');
  var links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var isOpen = links.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
    // Close the drawer automatically once a link is chosen (mobile UX)
    links.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { links.classList.remove('is-open'); });
    });
  }

  // 3. Active-link highlighting based on the current file name
  var current = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a[href]').forEach(function (a) {
    var href = a.getAttribute('href').split('#')[0];
    if (href === current || (current === '' && href === 'index.html')) {
      a.setAttribute('aria-current', 'page');
    }
  });
});
