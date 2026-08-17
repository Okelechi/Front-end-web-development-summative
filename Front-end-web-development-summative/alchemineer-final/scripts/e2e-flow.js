/* Headless Chrome: landing Lottie + quiz interaction + overlay stays hidden. */
var puppeteer = require('puppeteer-core');
var chrome = process.env.CHROME_PATH ||
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

(async function () {
  var browser = await puppeteer.launch({
    executablePath: chrome,
    headless: 'new',
    args: ['--no-sandbox']
  });
  var page = await browser.newPage();
  var errors = [];
  page.on('pageerror', function (err) { errors.push(String(err)); });
  var fail = [];

  await page.goto('http://127.0.0.1:5500/index.html', { waitUntil: 'networkidle0', timeout: 25000 });
  await sleep(800);
  var landing = await page.evaluate(function () {
    var mount = document.getElementById('hero-lottie');
    return {
      hasMount: !!mount,
      svgCount: mount ? mount.querySelectorAll('svg').length : 0,
      overlayOnLanding: !!document.getElementById('lock-overlay')
    };
  });
  if (!landing.hasMount) fail.push('landing missing #hero-lottie');
  if (landing.svgCount < 1) fail.push('Lottie did not inject an SVG');

  await page.evaluate(function () {
    localStorage.setItem('alchemineer_student', JSON.stringify({
      fullname: 'Test Student', email: 't.student@alustudent.com', studentid: 'SE2025-0142', phone: ''
    }));
  });
  await page.goto('http://127.0.0.1:5500/quiz.html', { waitUntil: 'domcontentloaded', timeout: 20000 });
  await page.waitForSelector('.option-card', { timeout: 8000 });
  var firstPrompt = await page.$eval('.question-prompt', function (el) { return el.textContent; });
  await page.click('.option-card');
  await page.click('#next-btn');
  await sleep(250);
  var after = await page.evaluate(function () {
    var overlay = document.getElementById('lock-overlay');
    return {
      overlayDisplay: window.getComputedStyle(overlay).display,
      prompt: (document.querySelector('.question-prompt') || {}).textContent || '',
      timer: (document.getElementById('timer-display') || {}).textContent || ''
    };
  });
  if (after.overlayDisplay !== 'none') fail.push('overlay appeared after answering Q1');
  if (after.prompt === firstPrompt) fail.push('question did not advance after Next');

  await page.goto('http://127.0.0.1:5500/contact.html', { waitUntil: 'domcontentloaded' });
  var contactPhoto = await page.$('img');
  if (!contactPhoto) fail.push('contact photo slot missing');

  await browser.close();

  if (errors.length) fail.push('page errors: ' + errors.join(' | '));
  if (fail.length) {
    console.error('FAIL');
    fail.forEach(function (f) { console.error(' - ' + f); });
    process.exit(1);
  }
  console.log('OK landing Lottie + quiz advance + overlay stays hidden. timer after Q1=' + after.timer);
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
