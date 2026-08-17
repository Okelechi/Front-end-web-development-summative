/* =========================================================================
   results.js — renders results.html from localStorage:
     'alchemineer_results' — written by js/quiz.js at quiz end
     'alchemineer_student' — written by index.html's intake form (optional)

   Contains the required HTML5 Canvas 2D radar chart. Drawn with the
   standard Canvas API. No external charting library.
   ========================================================================= */

var CATEGORY_META = {
  interest:            { label: 'Interest',            color: '#2F6BFF' },
  problemSolving:       { label: 'Problem Solving',      color: '#1F9D7A' },
  technicalReasoning:   { label: 'Technical Reasoning',  color: '#4F7CFF' },
  workPreference:       { label: 'Work Style',           color: '#E5484D' },
  persistence:          { label: 'Persistence',          color: '#C96B2B' }
};

var LEGEND_COLORS = ['#2F6BFF', '#1F9D7A', '#4C82FF', '#E5484D', '#C96B2B'];

var TRACK_META = {
  arvr: {
    name: 'AR / VR Development',
    blurb: 'Your answers show a consistent pull toward spatial work: prototypes you can put on, scenes people step into, and problems that live in three dimensions rather than on a page.',
    project: 'Build a simple 3D object viewer you can rotate and inspect with a mouse or touch. It is the smallest useful taste of working in space.',
    anchor: 'arvr',
    plan: [
      'Install a beginner-friendly 3D editor or engine and complete one official getting-started scene this week.',
      'Rebuild that scene as a 3D object viewer with rotate and zoom. Keep the scope to a single object.',
      'Show the viewer to a classmate, write down three comfort or control problems, and fix one of them.'
    ]
  },
  lowlevel: {
    name: 'Low-Level Programming',
    blurb: 'Your answers show a preference for working close to the machine: memory, instructions, and the reason a program is slow, not only the fact that it is.',
    project: 'Reimplement a small Unix command-line tool such as grep or wc from scratch. It is a compact way to get comfortable with memory and input.',
    anchor: 'lowlevel',
    plan: [
      'Write a short C or Rust program that reads a file and prints a line count. Do not use a high-level helper for the scan.',
      'Add a search flag so the same program can find a phrase, and trace one failing case in a debugger.',
      'Write a one-page note on what the program does with memory, then pick the next Unix tool to rebuild.'
    ]
  },
  fullstack: {
    name: 'Full-Stack Web Development',
    blurb: 'Your answers show a preference for the whole slice of a product: the interface, the server, and the data, finished enough that another person can use it.',
    project: 'Build a small task tracker backed by a real database, with your own inline-validated forms. That is the same pattern this application uses.',
    anchor: 'fullstack',
    plan: [
      'Ship a single HTML page with a validated form that stores tasks in the browser. No framework.',
      'Move the same tasks behind a small server and a real database, then reload them on the next visit.',
      'Add one feature a classmate asks for, and keep the validation inline under each field.'
    ]
  },
  ml: {
    name: 'Machine Learning',
    blurb: 'Your answers show a preference for data, measurement, and long feedback loops: changing one variable, reading the result, and only then deciding the next step.',
    project: 'Train a simple spam or sentiment classifier on a public dataset. The first version is allowed to be rough.',
    anchor: 'ml',
    plan: [
      'Load a public text dataset and write down three facts about it before you train anything.',
      'Train a first classifier, record accuracy, then change one input or setting and record the new number.',
      'Write a short explanation of why the second run moved, and name the next experiment you will run.'
    ]
  }
};

document.addEventListener('DOMContentLoaded', function () {
  var stored;
  try { stored = JSON.parse(localStorage.getItem('alchemineer_results') || 'null'); } catch (e) { stored = null; }

  var emptyState = document.getElementById('results-empty');
  var content = document.getElementById('results-content');

  if (!stored || !stored.results) {
    emptyState.hidden = false;
    return;
  }
  content.hidden = false;

  var results = stored.results;

  var student = null;
  try { student = JSON.parse(localStorage.getItem('alchemineer_student') || 'null'); } catch (e) { student = null; }

  var greetingEl = document.getElementById('results-greeting');
  if (student && student.fullname) {
    greetingEl.textContent = 'Your profile, ' + student.fullname.split(' ')[0];
  }

  var timeoutNote = document.getElementById('results-timeout-note');
  if (stored.timedOut) {
    timeoutNote.textContent = 'Time ran out before you finished every question. This profile is based on what you completed.';
  }

  var narrativeEl = document.getElementById('results-narrative');
  if (narrativeEl) {
    narrativeEl.textContent = buildNarrative(results, student);
  }

  drawRadarChart(results.categories);
  renderLegend(results.categories);
  renderBreakdown(results.categories);
  renderTrackRecommendation(results);
  renderStartingPlan(results);
});

/* -------------------------------------------------------------------------
   PROFILE NARRATIVE — one formal-coach paragraph, no em dashes
   ---------------------------------------------------------------------- */
function buildNarrative(results, student) {
  var top = TRACK_META[results.topTrack] || TRACK_META.fullstack;
  var first = student && student.fullname ? student.fullname.split(' ')[0] : 'You';
  var opener = first === 'You' ? 'Your answers' : first + ', your answers';
  var second = '';
  if (results.hasCloseSecond && results.secondTrack) {
    var other = TRACK_META[results.secondTrack];
    second = ' ' + other.name + ' sits close enough to treat as a serious second option.';
  }
  return opener + ' form a coherent picture. The strongest alignment is ' + top.name + '.' + second +
    ' The chart below is the five-dimension reading. Use it as evidence, then start the plan at the bottom of this page.';
}

/* -------------------------------------------------------------------------
   CANVAS RADAR / SPIDER CHART — plain 2D context, no libraries.
   Device-pixel-ratio scaling keeps the lines sharp on high-density screens.
   A resize listener redraws so the chart stays correct if the window changes.
   ---------------------------------------------------------------------- */
function drawRadarChart(categories) {
  var canvas = document.getElementById('radar-canvas');
  var ctx = canvas.getContext('2d');
  var cssSize = 440;
  var dpr = window.devicePixelRatio || 1;
  canvas.width = cssSize * dpr;
  canvas.height = cssSize * dpr;
  canvas.style.width = cssSize + 'px';
  canvas.style.height = cssSize + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  var W = cssSize, H = cssSize;
  var cx = W / 2, cy = H / 2;
  var radius = Math.min(W, H) / 2 - 56;

  var keys = ['interest', 'problemSolving', 'technicalReasoning', 'workPreference', 'persistence'];
  var count = keys.length;
  var angleStep = (Math.PI * 2) / count;
  var startAngle = -Math.PI / 2;

  function pointFor(index, valueRatio) {
    var angle = startAngle + index * angleStep;
    return {
      x: cx + Math.cos(angle) * radius * valueRatio,
      y: cy + Math.sin(angle) * radius * valueRatio
    };
  }

  ctx.clearRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(19,17,26,0.10)';
  ctx.lineWidth = 1;
  [0.25, 0.5, 0.75, 1].forEach(function (ring) {
    ctx.beginPath();
    for (var i = 0; i <= count; i++) {
      var p = pointFor(i % count, ring);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  });

  ctx.font = '11px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(19,17,26,0.62)';
  ctx.textAlign = 'center';
  for (var i = 0; i < count; i++) {
    var edge = pointFor(i, 1);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(edge.x, edge.y);
    ctx.strokeStyle = 'rgba(19,17,26,0.12)';
    ctx.stroke();

    var labelPoint = pointFor(i, 1.16);
    var label = CATEGORY_META[keys[i]].label;
    var words = label.split(' ');
    if (words.length > 1) {
      ctx.fillText(words[0], labelPoint.x, labelPoint.y - 4);
      ctx.fillText(words.slice(1).join(' '), labelPoint.x, labelPoint.y + 9);
    } else {
      ctx.fillText(label, labelPoint.x, labelPoint.y);
    }
  }

  ctx.beginPath();
  for (var j = 0; j <= count; j++) {
    var idx = j % count;
    var ratio = (categories[keys[idx]] || 0) / 100;
    var pt = pointFor(idx, ratio);
    if (j === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(47,107,255,0.16)';
  ctx.fill();
  ctx.strokeStyle = '#2F6BFF';
  ctx.lineWidth = 2;
  ctx.stroke();

  for (var k = 0; k < count; k++) {
    var ratioK = (categories[keys[k]] || 0) / 100;
    var dot = pointFor(k, ratioK);
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#2F6BFF';
    ctx.stroke();
  }
}

var _radarCategories = null;
window.addEventListener('resize', function () {
  if (_radarCategories) drawRadarChart(_radarCategories);
});

function renderLegend(categories) {
  _radarCategories = categories;
  var keys = ['interest', 'problemSolving', 'technicalReasoning', 'workPreference', 'persistence'];
  var legend = document.getElementById('chart-legend');
  legend.innerHTML = keys.map(function (key, i) {
    return '<div class="legend-item">' +
      '<span class="legend-dot" style="background:' + LEGEND_COLORS[i] + '"></span>' +
      '<span class="legend-label">' + CATEGORY_META[key].label + '</span>' +
      '<span class="legend-value">' + (categories[key] || 0) + '%</span>' +
      '</div>';
  }).join('');
}

/* -------------------------------------------------------------------------
   DESCRIPTIVE FEEDBACK per category band (formal coach, no em dashes)
   ---------------------------------------------------------------------- */
function feedbackFor(key, score) {
  var bands = {
    interest: {
      high: 'You choose projects because the subject itself holds your attention. That is a reliable signal when you pick a specialisation.',
      mid: 'You have clear pockets of curiosity, even if one corner of the field has not settled yet.',
      low: 'Nothing in this set of questions fully held you. Sample two tracks on purpose before you commit.'
    },
    problemSolving: {
      high: 'Under pressure you investigate before you guess. That habit compounds quickly in this degree.',
      mid: 'You solve problems reasonably well, though you sometimes reach for a shortcut before the failure is fully understood.',
      low: 'Debugging pressure currently pushes you away from the error. Practice reading the message in full before you change code.'
    },
    technicalReasoning: {
      high: 'You reason through structure cleanly and prefer an efficient approach over brute force.',
      mid: 'Your technical reasoning is sound but not yet automatic. Structured practice with data structures will sharpen it.',
      low: 'Structured technical reasoning is an area to invest in on purpose. It is a skill you can train, not a fixed trait.'
    },
    workPreference: {
      high: 'You work well with a team and a clear direction. Roles that share progress daily will likely suit you.',
      mid: 'You sit between independent and collaborative work. Notice which of the two leaves you drained after a long day.',
      low: 'You lean toward independent, self-directed work. Tracks and roles with more autonomy will likely suit you better.'
    },
    persistence: {
      high: 'You stay with hard, ambiguous problems past the point most people stop. That is a genuine advantage in engineering.',
      mid: 'You persist reasonably well, with occasional pulls toward tasks that reward you more quickly.',
      low: 'Long, uncertain problems currently wear you down. Build small finished wins into larger projects so the next step stays visible.'
    }
  };
  var band = score >= 70 ? 'high' : score >= 40 ? 'mid' : 'low';
  return bands[key][band];
}

function renderBreakdown(categories) {
  var keys = ['interest', 'problemSolving', 'technicalReasoning', 'workPreference', 'persistence'];
  var list = document.getElementById('breakdown-list');
  list.innerHTML = keys.map(function (key) {
    var score = categories[key] || 0;
    return '<div class="breakdown-item">' +
      '<div class="breakdown-top"><h3>' + CATEGORY_META[key].label + '</h3><span class="breakdown-score">' + score + '%</span></div>' +
      '<div class="breakdown-bar-track"><div class="breakdown-bar-fill" style="width:' + score + '%"></div></div>' +
      '<p>' + feedbackFor(key, score) + '</p>' +
      '</div>';
  }).join('');
}

/* -------------------------------------------------------------------------
   TRACK RECOMMENDATION + CLOSE SECOND + STARTING PLAN
   ---------------------------------------------------------------------- */
function renderTrackRecommendation(results) {
  var top = results.topTrack;
  var meta = TRACK_META[top] || TRACK_META.fullstack;
  var el = document.getElementById('track-recommendation');
  var pct = (results.trackPercentages && results.trackPercentages[top]) || 0;

  var secondHtml = '';
  if (results.hasCloseSecond && results.secondTrack) {
    var second = TRACK_META[results.secondTrack];
    var secondPct = (results.trackPercentages && results.trackPercentages[results.secondTrack]) || 0;
    secondHtml =
      '<div class="close-second">' +
        '<h3>A close second</h3>' +
        '<p>Your profile also leans toward <strong>' + second.name + '</strong> (' + secondPct +
        '%). The gap is small enough that both paths are honest options. Compare them on the tracks page before you commit.</p>' +
        '<a href="explore-tracks.html#' + second.anchor + '" class="btn btn-ghost">Read ' + second.name + '</a>' +
      '</div>';
  }

  el.innerHTML =
    '<div class="track-rec">' +
      '<p class="eyebrow track-rec-eyebrow">Recommended track · ' + pct + '% affinity</p>' +
      '<h2>' + meta.name + '</h2>' +
      '<p>' + meta.blurb + '</p>' +
      '<div class="track-rec-actions">' +
        '<a href="explore-tracks.html#' + meta.anchor + '" class="btn btn-primary">See ' + meta.name + ' projects</a>' +
        '<a href="explore-tracks.html" class="btn btn-ghost">Compare all tracks</a>' +
      '</div>' +
      secondHtml +
    '</div>';
}

function renderStartingPlan(results) {
  var el = document.getElementById('starting-plan');
  if (!el) return;
  var meta = TRACK_META[results.topTrack] || TRACK_META.fullstack;
  var steps = (meta.plan || []).map(function (step, i) {
    return '<li><span>' + (i + 1) + '</span><p>' + step + '</p></li>';
  }).join('');

  el.innerHTML =
    '<p class="eyebrow">Your starting plan</p>' +
    '<h2>Three steps in ' + meta.name + '.</h2>' +
    '<p class="plan-lede">This is the first stretch of a learning journey, not a career sentence. Finish step one before you enlarge the scope.</p>' +
    '<ol class="plan-steps">' + steps + '</ol>' +
    '<p class="plan-note">First project in full: ' + meta.project + '</p>';
}
