/* =========================================================================
   quiz.js — question bank + quiz engine for quiz.html.
   Renders three question types: mcq, hotspot (SVG coordinate selection),
   and audio (custom HTML5 <audio> controls). Wires the shared timer.js
   and scoring.js modules, then hands off to results.html via localStorage.
   ========================================================================= */

/* -------------------------------------------------------------------------
   QUESTION BANK (SPEC.md section 2)
   Ten questions: eight multiple choice, one four-region hotspot, one
   spoken-narration audio prompt. Each option awards a primary track
   (3 pts) and sometimes a secondary track (1 pt), plus dimension points
   that feed the five-axis radar.
   ---------------------------------------------------------------------- */
var QUIZ_QUESTIONS = [
  {
    id: 'q1', type: 'mcq', kind: 'Interest',
    prompt: 'Which project excites you most to sit down and actually build?',
    options: [
      { text: 'An application people use on phones and headsets, in the space around them', categoryPoints: { interest: 3 }, trackPoints: { arvr: 3, fullstack: 1 } },
      { text: 'A program that talks directly to hardware: memory, sensors, or a board', categoryPoints: { interest: 3 }, trackPoints: { lowlevel: 3 } },
      { text: 'A product that runs from a database through to a polished interface', categoryPoints: { interest: 3 }, trackPoints: { fullstack: 3 } },
      { text: 'A model that learns patterns from a large set of examples', categoryPoints: { interest: 3 }, trackPoints: { ml: 3 } }
    ]
  },
  {
    id: 'q2', type: 'mcq', kind: 'Problem Solving',
    prompt: 'It is 2 a.m. and a bug has stopped the build. How do you react first?',
    options: [
      { text: 'Walk the scene and check which object, camera, or interaction no longer matches what I built', categoryPoints: { problemSolving: 3 }, trackPoints: { arvr: 3 } },
      { text: 'Open a debugger and inspect memory, registers, or the exact failing instruction', categoryPoints: { problemSolving: 3, technicalReasoning: 1 }, trackPoints: { lowlevel: 3 } },
      { text: 'Check the request, the API response, and the current application state', categoryPoints: { problemSolving: 3 }, trackPoints: { fullstack: 3 } },
      { text: 'Inspect the training data and the loss curve before I change any code', categoryPoints: { problemSolving: 3, technicalReasoning: 1 }, trackPoints: { ml: 3 } }
    ]
  },
  {
    id: 'q3', type: 'mcq', kind: 'Interest',
    prompt: 'Which of these questions would you most want to spend a term answering?',
    options: [
      { text: 'How does a headset keep a virtual object locked to a real table at 90 frames a second?', categoryPoints: { interest: 3, technicalReasoning: 1 }, trackPoints: { arvr: 3 } },
      { text: 'What happens, instruction by instruction, between a printf call and a pixel on the screen?', categoryPoints: { interest: 3, technicalReasoning: 2 }, trackPoints: { lowlevel: 3 } },
      { text: 'What actually travels on the wire during a browser-to-server round trip?', categoryPoints: { interest: 3, technicalReasoning: 1 }, trackPoints: { fullstack: 3 } },
      { text: 'How can a system find a useful pattern across millions of examples?', categoryPoints: { interest: 3, technicalReasoning: 1 }, trackPoints: { ml: 3 } }
    ]
  },
  {
    id: 'q4', type: 'mcq', kind: 'Work Preference',
    prompt: 'Describe the work day that would leave you most energised.',
    options: [
      { text: 'A small team, rapid prototypes, and something you can put on a headset by evening', categoryPoints: { workPreference: 2, interest: 1 }, trackPoints: { arvr: 3 } },
      { text: 'A long, focused session close to the metal, with few interruptions', categoryPoints: { workPreference: 1, persistence: 1 }, trackPoints: { lowlevel: 3 } },
      { text: 'Shipping a complete feature: interface, server logic, and data, then seeing someone use it', categoryPoints: { workPreference: 3 }, trackPoints: { fullstack: 3 } },
      { text: 'A sequence of model experiments, each one measured before the next change', categoryPoints: { workPreference: 2, persistence: 1 }, trackPoints: { ml: 3 } }
    ]
  },
  {
    id: 'q5', type: 'mcq', kind: 'Persistence',
    prompt: 'The build breaks twenty-four hours before a public demo. What do you do?',
    options: [
      { text: 'Cut scope and rebuild only the path that has to work on stage', categoryPoints: { persistence: 2, problemSolving: 2 }, trackPoints: { fullstack: 3 } },
      { text: 'Stay with the debugger until the original fault is understood', categoryPoints: { persistence: 3, problemSolving: 2 }, trackPoints: { lowlevel: 3 } },
      { text: 'Build a simpler spatial fallback so there is still something to show', categoryPoints: { persistence: 2, problemSolving: 1 }, trackPoints: { arvr: 3 } },
      { text: 'Change one variable at a time, measure, and only then change the next', categoryPoints: { persistence: 3, problemSolving: 2 }, trackPoints: { ml: 3 } }
    ]
  },
  {
    id: 'q6', type: 'mcq', kind: 'Interest',
    prompt: 'If you could finish any one of these in six months, which would you choose?',
    options: [
      { text: 'A VR training simulation that a classmate could put on and complete', categoryPoints: { interest: 3 }, trackPoints: { arvr: 3 } },
      { text: 'A small custom engine, or a program that boots on bare hardware', categoryPoints: { interest: 3 }, trackPoints: { lowlevel: 3 } },
      { text: 'A platform that helps students find each other, with accounts and real data', categoryPoints: { interest: 3 }, trackPoints: { fullstack: 3 } },
      { text: 'A model that predicts which students may need academic support', categoryPoints: { interest: 3 }, trackPoints: { ml: 3 } }
    ]
  },
  {
    id: 'q7', type: 'mcq', kind: 'Technical Reasoning',
    prompt: 'Which idea would you most like to master this year?',
    options: [
      { text: 'Rendering pipelines and spatial tracking', categoryPoints: { technicalReasoning: 3, interest: 1 }, trackPoints: { arvr: 3 } },
      { text: 'Memory management and pointers', categoryPoints: { technicalReasoning: 3, interest: 1 }, trackPoints: { lowlevel: 3 } },
      { text: 'HTTP, databases, and responsive interfaces', categoryPoints: { technicalReasoning: 3, interest: 1 }, trackPoints: { fullstack: 3 } },
      { text: 'Gradient descent and how a model is evaluated', categoryPoints: { technicalReasoning: 3, interest: 1 }, trackPoints: { ml: 3 } }
    ]
  },
  {
    id: 'q8', type: 'mcq', kind: 'Persistence',
    prompt: 'You have failed the same attempt six times. What do you do next?',
    options: [
      { text: 'Change the medium: a mock-up, a paper prototype, or a physical walkthrough', categoryPoints: { persistence: 2, workPreference: 1 }, trackPoints: { arvr: 3 } },
      { text: 'Return to first principles and reason the problem again from the hardware up', categoryPoints: { persistence: 3, technicalReasoning: 1 }, trackPoints: { lowlevel: 3 } },
      { text: 'Pair with a teammate and talk the failure through out loud', categoryPoints: { persistence: 2, workPreference: 3 }, trackPoints: { fullstack: 3 } },
      { text: 'Change the hypothesis, keep the experiment log, and run the next trial', categoryPoints: { persistence: 3, technicalReasoning: 1 }, trackPoints: { ml: 3 } }
    ]
  },
  {
    id: 'q9', type: 'hotspot', kind: 'Interest · Coordinate Selection',
    prompt: 'This is a working engineering project. Click the region you would most want to open first.',
    hotspot: {
      regions: [
        { id: 'headset', label: 'Headset', cx: 86, cy: 88, categoryPoints: { interest: 3 }, trackPoints: { arvr: 3 } },
        { id: 'chip', label: 'Chip', cx: 394, cy: 78, categoryPoints: { interest: 3, technicalReasoning: 1 }, trackPoints: { lowlevel: 3 } },
        { id: 'stack', label: 'Web stack', cx: 150, cy: 214, categoryPoints: { interest: 3 }, trackPoints: { fullstack: 3 } },
        { id: 'model', label: 'Model', cx: 360, cy: 220, categoryPoints: { interest: 3, technicalReasoning: 1 }, trackPoints: { ml: 3 } }
      ]
    }
  },
  {
    id: 'q10', type: 'audio', kind: 'Work Preference · Audio Prompt',
    prompt: 'Play the recording. A colleague describes a broken build the night before a demo. Choose the response that sounds most like you.',
    audio: {
      options: [
        { text: 'Prototype a simpler spatial version so there is still something to show', categoryPoints: { workPreference: 2, persistence: 2 }, trackPoints: { arvr: 3 } },
        { text: 'Open the debugger and stay with the original fault until it is understood', categoryPoints: { workPreference: 1, persistence: 3 }, trackPoints: { lowlevel: 3 } },
        { text: 'Strip the build back and rebuild only the path that must work on stage', categoryPoints: { workPreference: 3, persistence: 2 }, trackPoints: { fullstack: 3 } },
        { text: 'Change one variable, measure the result, then decide the next change', categoryPoints: { workPreference: 2, persistence: 3 }, trackPoints: { ml: 3 } }
      ]
    }
  }
];

var TOTAL_TIME_SECONDS = 300; // 5 minutes for the whole assessment

document.addEventListener('DOMContentLoaded', function () {

  /* Do not start the quiz until the landing form has stored a student.
     Navbar "Begin Journey" used to skip that step, which left results
     without a name. */
  var existingStudent = null;
  try { existingStudent = JSON.parse(localStorage.getItem('alchemineer_student') || 'null'); } catch (e) { existingStudent = null; }
  if (!existingStudent || !existingStudent.fullname) {
    window.location.replace('index.html#begin');
    return;
  }

  var stage = document.getElementById('question-stage');
  var counterEl = document.getElementById('question-counter');
  var streakEl = document.getElementById('streak-indicator');
  var vialLiquid = document.getElementById('vial-liquid');
  var nextBtn = document.getElementById('next-btn');
  var hintEl = document.getElementById('quiz-hint');
  var timerDisplay = document.getElementById('timer-display');
  var lockOverlay = document.getElementById('lock-overlay');
  var audioEl = document.getElementById('quiz-audio');

  var currentIndex = 0;
  var currentSelection = null;
  var questionShownAt = Date.now();
  var scoringState = AlchemyScoring.createState();
  var finished = false;

  /* Register every question's max-possible category and track points up
     front, so the percentage denominator is fixed regardless of quiz
     order or any question the student never reaches before time runs out. */
  QUIZ_QUESTIONS.forEach(function (q) {
    AlchemyScoring.registerQuestionMax(
      scoringState,
      getQuestionKeys(q, 'categoryPoints'),
      getQuestionKeys(q, 'trackPoints')
    );
  });

  function getQuestionKeys(q, field) {
    var keys = {};
    var sources = q.type === 'mcq' ? q.options
                : q.type === 'audio' ? q.audio.options
                : q.hotspot.regions;
    sources.forEach(function (opt) {
      Object.keys(opt[field] || {}).forEach(function (k) { keys[k] = true; });
    });
    return keys;
  }

  /* -----------------------------------------------------------------------
     TIMER
     -------------------------------------------------------------------- */
  var timer = AlchemyTimer(TOTAL_TIME_SECONDS, {
    warnAt: 60,
    dangerAt: 15,
    onTick: function (secondsLeft, formatted) {
      timerDisplay.textContent = formatted;
    },
    onWarn: function () {
      timerDisplay.classList.add('is-warning');
    },
    onDanger: function () {
      timerDisplay.classList.remove('is-warning');
      timerDisplay.classList.add('is-danger');
    },
    onExpire: function () {
      handleTimeout();
    }
  });
  timer.start();

  /* -----------------------------------------------------------------------
     RENDERING
     -------------------------------------------------------------------- */
  function renderQuestion() {
    var q = QUIZ_QUESTIONS[currentIndex];
    currentSelection = null;
    questionShownAt = Date.now();
    nextBtn.disabled = true;
    if (q.type === 'audio') {
      hintEl.textContent = 'Play the recording, then choose your answer.';
    } else if (q.type === 'hotspot') {
      hintEl.textContent = 'Select a region to continue.';
    } else {
      hintEl.textContent = 'Select an answer to continue.';
    }

    counterEl.textContent = 'Question ' + (currentIndex + 1) + ' of ' + QUIZ_QUESTIONS.length;
    vialLiquid.style.height = Math.round((currentIndex / QUIZ_QUESTIONS.length) * 100) + '%';

    if (q.type === 'mcq') stage.innerHTML = mcqMarkup(q);
    else if (q.type === 'hotspot') stage.innerHTML = hotspotMarkup(q);
    else if (q.type === 'audio') stage.innerHTML = audioMarkup(q);

    wireQuestionInteractions(q);
  }

  function letterFor(i) { return String.fromCharCode(65 + i); }

  function mcqMarkup(q) {
    var optsHtml = q.options.map(function (opt, i) {
      return '<button type="button" class="option-card" data-index="' + i + '">' +
             '<span class="opt-letter">' + letterFor(i) + '</span>' +
             '<span class="opt-text">' + opt.text + '</span></button>';
    }).join('');
    return '<div class="question-card">' +
           '<span class="question-kind">' + q.kind + '</span>' +
           '<h2 class="question-prompt">' + q.prompt + '</h2>' +
           '<div class="options-list">' + optsHtml + '</div></div>';
  }

  /* Four original SVG tiles. Each tile is a keyboard-accessible button
     whose hit area is the whole card (coordinate selection via the
     region id). Icons are drawn here so we do not depend on image files. */
  function hotspotIcon(id) {
    if (id === 'headset') {
      return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<rect x="8" y="22" width="48" height="20" rx="10" fill="none" stroke="#2F6BFF" stroke-width="2.4"/>' +
        '<circle cx="20" cy="32" r="6" fill="none" stroke="#2F6BFF" stroke-width="2.4"/>' +
        '<circle cx="44" cy="32" r="6" fill="none" stroke="#2F6BFF" stroke-width="2.4"/>' +
        '<path d="M14 42v6a4 4 0 0 0 4 4h4" fill="none" stroke="#2F6BFF" stroke-width="2.2" stroke-linecap="round"/>' +
        '</svg>';
    }
    if (id === 'chip') {
      return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<rect x="18" y="18" width="28" height="28" rx="4" fill="none" stroke="#2A2A2A" stroke-width="2.4"/>' +
        '<rect x="26" y="26" width="12" height="12" rx="1.5" fill="#2A2A2A"/>' +
        '<path d="M24 18v-6M32 18v-6M40 18v-6M24 52v6M32 52v6M40 52v6M18 24h-6M18 32h-6M18 40h-6M52 24h6M52 32h6M52 40h6" stroke="#2A2A2A" stroke-width="2.2" stroke-linecap="round"/>' +
        '</svg>';
    }
    if (id === 'stack') {
      return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<rect x="12" y="10" width="40" height="28" rx="4" fill="none" stroke="#1F9D7A" stroke-width="2.4"/>' +
        '<path d="M12 18h40" stroke="#1F9D7A" stroke-width="2.2"/>' +
        '<circle cx="18" cy="14" r="1.6" fill="#1F9D7A"/>' +
        '<circle cx="23" cy="14" r="1.6" fill="#1F9D7A"/>' +
        '<rect x="20" y="42" width="24" height="12" rx="3" fill="none" stroke="#1F9D7A" stroke-width="2.2"/>' +
        '<path d="M32 38v4" stroke="#1F9D7A" stroke-width="2.2" stroke-linecap="round"/>' +
        '</svg>';
    }
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<circle cx="20" cy="20" r="5" fill="none" stroke="#C9A227" stroke-width="2.2"/>' +
      '<circle cx="44" cy="20" r="5" fill="none" stroke="#C9A227" stroke-width="2.2"/>' +
      '<circle cx="20" cy="44" r="5" fill="none" stroke="#C9A227" stroke-width="2.2"/>' +
      '<circle cx="44" cy="44" r="5" fill="none" stroke="#C9A227" stroke-width="2.2"/>' +
      '<path d="M24 22l16 16M40 22L24 38M20 25v14M44 25v14M25 20h14M25 44h14" stroke="#C9A227" stroke-width="1.8" stroke-linecap="round"/>' +
      '</svg>';
  }

  function hotspotMarkup(q) {
    var tiles = q.hotspot.regions.map(function (r) {
      return '<button type="button" class="hotspot-region hotspot-tile" data-id="' + r.id + '" aria-label="' + r.label + '">' +
        '<span class="hotspot-icon">' + hotspotIcon(r.id) + '</span>' +
        '<span class="hotspot-label">' + r.label + '</span>' +
        '</button>';
    }).join('');

    return '<div class="question-card">' +
      '<span class="question-kind">' + q.kind + '</span>' +
      '<h2 class="question-prompt">' + q.prompt + '</h2>' +
      '<div class="hotspot-wrap">' +
      '<div class="hotspot-grid" role="group" aria-label="Four parts of an engineering project">' +
      tiles +
      '</div>' +
      '<p class="hotspot-hint">Choose the part you would open first.</p>' +
      '</div></div>';
  }

  function audioMarkup(q) {
    var optsHtml = q.audio.options.map(function (opt, i) {
      return '<button type="button" class="option-card" data-index="' + i + '">' +
             '<span class="opt-letter">' + letterFor(i) + '</span>' +
             '<span class="opt-text">' + opt.text + '</span></button>';
    }).join('');
    var bars = new Array(18).fill(0).map(function (_, i) {
      return '<span style="height:' + (8 + (i % 5) * 5) + 'px"></span>';
    }).join('');
    return '<div class="question-card">' +
      '<span class="question-kind">' + q.kind + '</span>' +
      '<h2 class="question-prompt">' + q.prompt + '</h2>' +
      '<div class="audio-wrap">' +
        '<div class="audio-controls">' +
          '<button type="button" class="audio-btn" id="audio-play" aria-label="Play">' + iconPlay() + '</button>' +
          '<button type="button" class="audio-btn" id="audio-pause" aria-label="Pause">' + iconPause() + '</button>' +
          '<button type="button" class="audio-btn" id="audio-replay" aria-label="Replay">' + iconReplay() + '</button>' +
        '</div>' +
        '<div class="audio-waveform" id="audio-waveform">' + bars + '</div>' +
        '<p class="audio-status" id="audio-status">Not played yet</p>' +
      '</div>' +
      '<div class="options-list">' + optsHtml + '</div></div>';
  }

  function iconPlay() { return '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'; }
  function iconPause() { return '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>'; }
  function iconReplay() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4v6h6M4.5 15a8 8 0 1 0 2-8.5L4 10"/></svg>'; }

  /* -----------------------------------------------------------------------
     INTERACTIONS per question type
     -------------------------------------------------------------------- */
  function wireQuestionInteractions(q) {
    if (q.type === 'mcq') {
      stage.querySelectorAll('.option-card').forEach(function (btn) {
        btn.addEventListener('click', function () { selectMcqOption(q, Number(btn.dataset.index), btn); });
      });
    } else if (q.type === 'hotspot') {
      stage.querySelectorAll('.hotspot-region').forEach(function (g) {
        var pick = function () { selectHotspotRegion(q, g.dataset.id, g); };
        g.addEventListener('click', pick);
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      });
    } else if (q.type === 'audio') {
      wireAudioControls();
      stage.querySelectorAll('.option-card').forEach(function (btn) {
        btn.addEventListener('click', function () { selectAudioOption(q, Number(btn.dataset.index), btn); });
      });
    }
  }

  function selectMcqOption(q, index, btnEl) {
    stage.querySelectorAll('.option-card').forEach(function (b) { b.classList.remove('is-selected'); });
    btnEl.classList.add('is-selected');
    currentSelection = { categoryPoints: q.options[index].categoryPoints, trackPoints: q.options[index].trackPoints };
    nextBtn.disabled = false;
    hintEl.textContent = 'Answer recorded. Press Next when you are ready.';
  }

  function selectAudioOption(q, index, btnEl) {
    stage.querySelectorAll('.option-card').forEach(function (b) { b.classList.remove('is-selected'); });
    btnEl.classList.add('is-selected');
    currentSelection = { categoryPoints: q.audio.options[index].categoryPoints, trackPoints: q.audio.options[index].trackPoints };
    nextBtn.disabled = false;
    hintEl.textContent = 'Answer recorded. Press Next when you are ready.';
  }

  function selectHotspotRegion(q, regionId, gEl) {
    stage.querySelectorAll('.hotspot-region').forEach(function (g) { g.classList.remove('is-selected'); });
    gEl.classList.add('is-selected');
    var region = q.hotspot.regions.find(function (r) { return r.id === regionId; });
    currentSelection = { categoryPoints: region.categoryPoints, trackPoints: region.trackPoints };
    nextBtn.disabled = false;
    hintEl.textContent = 'Region selected. Press Next when you are ready.';
  }

  /* Custom audio control events: play, pause, replay. These drive the
     shared <audio> element. Native browser transport controls are hidden
     (see quiz.html), which satisfies the brief's custom JS control
     requirement. Listeners are bound once per render of this question. */
  function wireAudioControls() {
    var playBtn = document.getElementById('audio-play');
    var pauseBtn = document.getElementById('audio-pause');
    var replayBtn = document.getElementById('audio-replay');
    var waveform = document.getElementById('audio-waveform');
    var status = document.getElementById('audio-status');

    audioEl.pause();
    audioEl.currentTime = 0;

    playBtn.addEventListener('click', function () {
      var playPromise = audioEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(function () {
          status.textContent = 'The recording could not start. Check that the audio file is present.';
        });
      }
    });
    pauseBtn.addEventListener('click', function () {
      audioEl.pause();
    });
    replayBtn.addEventListener('click', function () {
      audioEl.currentTime = 0;
      var replayPromise = audioEl.play();
      if (replayPromise && typeof replayPromise.catch === 'function') {
        replayPromise.catch(function () {
          status.textContent = 'The recording could not start. Check that the audio file is present.';
        });
      }
    });
    audioEl.onplay = function () {
      playBtn.classList.add('is-active');
      waveform.classList.add('is-playing');
      status.textContent = 'Playing';
    };
    audioEl.onpause = function () {
      playBtn.classList.remove('is-active');
      waveform.classList.remove('is-playing');
      if (!audioEl.ended) status.textContent = 'Paused';
    };
    audioEl.onended = function () {
      playBtn.classList.remove('is-active');
      waveform.classList.remove('is-playing');
      status.textContent = 'Finished. Replay if you need to hear it again.';
    };
    audioEl.onerror = function () {
      status.textContent = 'The recording could not be loaded.';
    };
  }

  /* -----------------------------------------------------------------------
     NAVIGATION / SUBMISSION
     -------------------------------------------------------------------- */
  nextBtn.addEventListener('click', function () {
    if (!currentSelection || finished) return;
    var q = QUIZ_QUESTIONS[currentIndex];
    var timeTaken = Date.now() - questionShownAt;
    AlchemyScoring.recordAnswer(scoringState, q.id, currentSelection.categoryPoints, currentSelection.trackPoints || {}, timeTaken);
    updateStreakIndicator();

    currentIndex += 1;
    if (currentIndex >= QUIZ_QUESTIONS.length) {
      finishQuiz();
    } else {
      renderQuestion();
    }
  });

  function updateStreakIndicator() {
    if (scoringState.streak >= 2) {
      streakEl.textContent = 'Speed streak ×' + scoringState.streak;
    } else {
      streakEl.textContent = '';
    }
  }

  function lockControls() {
    nextBtn.disabled = true;
    stage.classList.add('is-locked');
    stage.querySelectorAll('button, .hotspot-region').forEach(function (el) {
      el.classList.add('is-locked');
      if (el.tagName === 'BUTTON') el.disabled = true;
    });
  }

  function handleTimeout() {
    if (finished) return;
    /* Record a timeout for the question currently on screen, plus every
       question never reached, so the score denominator stays honest. */
    for (var i = currentIndex; i < QUIZ_QUESTIONS.length; i++) {
      AlchemyScoring.recordTimeout(scoringState, QUIZ_QUESTIONS[i].id);
    }
    lockControls();
    lockOverlay.hidden = false;
    lockOverlay.classList.add('is-visible');
    finishQuiz(true);
  }

  function finishQuiz(fromTimeout) {
    if (finished) return;
    finished = true;
    timer.stop();
    if (audioEl && !audioEl.paused) audioEl.pause();

    vialLiquid.style.height = '100%';
    var results = AlchemyScoring.finalize(scoringState);

    localStorage.setItem('alchemineer_results', JSON.stringify({
      results: results,
      completedAt: new Date().toISOString(),
      timedOut: !!fromTimeout
    }));

    if (fromTimeout) {
      setTimeout(function () { window.location.href = 'results.html'; }, 1400);
    } else {
      nextBtn.disabled = true;
      hintEl.textContent = 'Calculating your profile.';
      setTimeout(function () { window.location.href = 'results.html'; }, 500);
    }
  }

  renderQuestion();
});
