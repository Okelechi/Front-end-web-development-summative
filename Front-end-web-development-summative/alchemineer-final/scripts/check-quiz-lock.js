/* Regression: the timeout overlay must not cover the quiz on first paint.
   Classic failure: .lock-overlay { display: flex } beats the [hidden]
   attribute, so "Locking in your answers" is visible immediately. */

var fs = require('fs');
var path = require('path');
var root = path.join(__dirname, '..');
var css = fs.readFileSync(path.join(root, 'css/quiz.css'), 'utf8');
var html = fs.readFileSync(path.join(root, 'quiz.html'), 'utf8');
var js = fs.readFileSync(path.join(root, 'js/quiz.js'), 'utf8');
var globalCss = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');

var failures = [];

if (!/id="lock-overlay"/.test(html)) {
  failures.push('quiz.html is missing #lock-overlay');
}

/* The overlay must be hidden by default. Either [hidden] is honoured
   globally, or .lock-overlay is display:none until .is-visible. */
var hiddenHonoured = /\[hidden\]\s*\{[^}]*display\s*:\s*none/.test(globalCss)
  || /\[hidden\]\s*\{[^}]*display\s*:\s*none/.test(css);
var overlayStartsNone = /\.lock-overlay\s*\{[^}]*display\s*:\s*none/.test(css);
var overlayShownByClass = /\.lock-overlay\.is-visible/.test(css)
  || /\.lock-overlay\.is-open/.test(css);

if (!hiddenHonoured && !(overlayStartsNone && overlayShownByClass)) {
  failures.push('lock overlay can paint while hidden: add [hidden]{display:none} or .lock-overlay{display:none} + .is-visible');
}

/* Bare .lock-overlay { display:flex } without a hidden/is-visible split
   is the original bug. */
var bareBlock = css.match(/\.lock-overlay\s*\{[^}]+\}/);
if (bareBlock && /display\s*:\s*flex/.test(bareBlock[0]) && !hiddenHonoured && !overlayStartsNone) {
  failures.push('.lock-overlay sets display:flex unconditionally (overrides [hidden])');
}

if (!/classList\.add\(\s*['"]is-visible['"]\s*\)/.test(js) && !/hidden\s*=\s*false/.test(js)) {
  failures.push('quiz.js never reveals the overlay via is-visible or hidden=false');
}

if (!/id="question-stage"/.test(html)) {
  failures.push('quiz.html is missing #question-stage');
}

if (failures.length) {
  console.error('FAIL');
  failures.forEach(function (f) { console.error(' - ' + f); });
  process.exit(1);
}
console.log('OK quiz lock overlay will not cover the quiz on first paint');
