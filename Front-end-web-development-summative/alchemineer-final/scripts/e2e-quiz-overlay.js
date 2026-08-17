/* Headless Chrome: quiz page must show a question, not the lock overlay. */
var puppeteer = require('puppeteer-core');
var chrome = process.env.CHROME_PATH ||
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async function () {
  var browser = await puppeteer.launch({
    executablePath: chrome,
    headless: 'new',
    args: ['--no-sandbox']
  });
  var page = await browser.newPage();
  var errors = [];
  page.on('pageerror', function (err) { errors.push(String(err)); });

  await page.goto('http://127.0.0.1:5500/index.html', { waitUntil: 'domcontentloaded', timeout: 20000 });
  await page.evaluate(function () {
    localStorage.setItem('alchemineer_student', JSON.stringify({
      fullname: 'Test Student', email: 't.student@alustudent.com', studentid: 'SE2025-0142', phone: ''
    }));
  });
  await page.goto('http://127.0.0.1:5500/quiz.html', { waitUntil: 'domcontentloaded', timeout: 20000 });
  await page.waitForSelector('.option-card, .hotspot-region', { timeout: 8000 });

  var state = await page.evaluate(function () {
    var overlay = document.getElementById('lock-overlay');
    var stage = document.getElementById('question-stage');
    var cs = overlay ? window.getComputedStyle(overlay) : null;
    return {
      overlayDisplay: cs ? cs.display : 'missing',
      overlayHidden: overlay ? overlay.hasAttribute('hidden') : false,
      overlayVisibleClass: overlay ? overlay.classList.contains('is-visible') : false,
      questionText: stage ? (stage.textContent || '').trim().slice(0, 180) : '',
      hasOption: !!(stage && stage.querySelector('.option-card, .hotspot-region')),
      timer: (document.getElementById('timer-display') || {}).textContent || ''
    };
  });

  await browser.close();

  var fail = [];
  if (state.overlayDisplay !== 'none') fail.push('overlay display is ' + state.overlayDisplay + ' (should be none)');
  if (!state.overlayHidden) fail.push('overlay missing hidden attribute');
  if (state.overlayVisibleClass) fail.push('overlay has is-visible on first paint');
  if (!state.hasOption) fail.push('no question options rendered: ' + JSON.stringify(state.questionText));
  if (errors.length) fail.push('page errors: ' + errors.join(' | '));

  if (fail.length) {
    console.error('FAIL', JSON.stringify(state, null, 2));
    fail.forEach(function (f) { console.error(' - ' + f); });
    process.exit(1);
  }
  console.log('OK quiz renders question; overlay is hidden. timer=' + state.timer);
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
