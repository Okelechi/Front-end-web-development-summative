/* =========================================================================
   scoring.js — the ALCHEMINEER scoring engine.
   Pure logic, no DOM access, so quiz.js can call it during the quiz and
   results.js can re-read its stored output on a completely different page.

   Two parallel score systems (see SPEC.md):
     1. Five dimension categories drive the radar chart (0-100).
     2. Four track affinities decide the recommended specialisation.

   Speed / streak: a decisive answer (under 12s) increments a streak
   (cap 3). Each streak level adds 15% of that answer's affinity points,
   rounded up, capped at +1 point. The bonus is recorded for display and
   for the closeness gap, but NEVER allowed to change who ranks first.
   That keeps the multiplier visible without letting speed flip a track.
   ========================================================================= */

var AlchemyScoring = (function () {

  var CATEGORIES = ['interest', 'problemSolving', 'technicalReasoning', 'workPreference', 'persistence'];
  var TRACKS = ['arvr', 'lowlevel', 'fullstack', 'ml'];
  var SPEED_THRESHOLD_MS = 12000;
  var STREAK_CAP = 3;
  var STREAK_STEP = 0.15;
  var CLOSE_SECOND_GAP = 8;   // percentage points
  var INTEREST_SUPPORT = 40;  // interest % needed to surface a close second

  function createState() {
    return {
      actual: zeroMap(CATEGORIES),
      max: zeroMap(CATEGORIES),
      tracks: zeroMap(TRACKS),          // raw preference, used to rank
      tracksBoosted: zeroMap(TRACKS),   // raw + bounded streak bonus
      trackMax: zeroMap(TRACKS),
      firstPrimaryAt: {},               // earliest strong answer per track (tie-break)
      streak: 0,
      bestStreak: 0,
      answeredCount: 0,
      log: []
    };
  }

  function zeroMap(keys) {
    var m = {};
    keys.forEach(function (k) { m[k] = 0; });
    return m;
  }

  /* Register a question's maximum possible contribution BEFORE the user
     answers it, so unanswered / timed-out questions still count against
     the denominator. categoryWeights is a set of category keys the
     question can award. trackWeights is the same for tracks. */
  function registerQuestionMax(state, categoryWeights, trackWeights) {
    Object.keys(categoryWeights || {}).forEach(function (cat) {
      state.max[cat] = (state.max[cat] || 0) + 3;
    });
    Object.keys(trackWeights || {}).forEach(function (track) {
      state.trackMax[track] = (state.trackMax[track] || 0) + 3;
    });
  }

  /* Record an answer.
     categoryPoints: { interest: 0-3, ... } — preference only, no speed.
     trackPoints: { fullstack: 3, ml: 1, ... } — raw affinity.
     timeTakenMs: how long the student spent on this question.
  */
  function recordAnswer(state, questionId, categoryPoints, trackPoints, timeTakenMs) {
    var decisive = typeof timeTakenMs === 'number' && timeTakenMs <= SPEED_THRESHOLD_MS;

    if (decisive) {
      state.streak = Math.min(state.streak + 1, STREAK_CAP);
    } else {
      state.streak = 0;
    }
    state.bestStreak = Math.max(state.bestStreak, state.streak);

    Object.keys(categoryPoints || {}).forEach(function (cat) {
      state.actual[cat] = (state.actual[cat] || 0) + (categoryPoints[cat] || 0);
    });

    var rawSum = 0;
    var primaryTrack = null;
    var primaryValue = -1;
    Object.keys(trackPoints || {}).forEach(function (track) {
      var pts = trackPoints[track] || 0;
      rawSum += pts;
      state.tracks[track] = (state.tracks[track] || 0) + pts;
      state.tracksBoosted[track] = (state.tracksBoosted[track] || 0) + pts;
      if (pts > primaryValue) {
        primaryValue = pts;
        primaryTrack = track;
      }
    });

    if (primaryTrack && primaryValue >= 3 && state.firstPrimaryAt[primaryTrack] == null) {
      state.firstPrimaryAt[primaryTrack] = state.log.length;
    }

    /* Bounded streak bonus: 15% of this answer's affinity, rounded up,
       never more than +1, applied only to the primary track. */
    var bonus = 0;
    if (state.streak > 0 && rawSum > 0 && primaryTrack) {
      bonus = Math.min(1, Math.ceil(rawSum * STREAK_STEP * state.streak));
      state.tracksBoosted[primaryTrack] += bonus;
    }

    state.answeredCount += 1;
    state.log.push({
      questionId: questionId,
      timeTakenMs: timeTakenMs,
      decisive: decisive,
      streakBonus: bonus,
      multiplierApplied: Number((1 + state.streak * STREAK_STEP).toFixed(2))
    });
  }

  /* Called for a question the timer forced past without an answer:
     contributes 0 actual points but still counted in max (already
     registered), and breaks any active streak. */
  function recordTimeout(state, questionId) {
    state.streak = 0;
    state.log.push({ questionId: questionId, timeTakenMs: null, decisive: false, timedOut: true });
  }

  function percentMap(actual, maxKeys) {
    var percentages = {};
    Object.keys(maxKeys).forEach(function (key) {
      var max = maxKeys[key];
      var value = actual[key] || 0;
      percentages[key] = max > 0 ? Math.round(Math.min(value, max) / max * 100) : 0;
    });
    return percentages;
  }

  function finalize(state) {
    var categories = percentMap(state.actual, state.max);

    /* Track percentages use the boosted totals so speed is visible,
       but they are clamped to 100 so a long streak cannot overflow. */
    var trackPercentages = {};
    TRACKS.forEach(function (track) {
      var max = state.trackMax[track];
      var value = state.tracksBoosted[track] || 0;
      trackPercentages[track] = max > 0 ? Math.round(Math.min(value, max) / max * 100) : 0;
    });

    /* Rank on RAW affinity so a speed bonus cannot flip the winner.
       Tied raw totals break toward the track that received a strong
       answer earlier, not toward the faster streak. */
    var rankedTracks = TRACKS.slice().sort(function (a, b) {
      if (state.tracks[b] !== state.tracks[a]) return state.tracks[b] - state.tracks[a];
      var aFirst = state.firstPrimaryAt[a];
      var bFirst = state.firstPrimaryAt[b];
      if (aFirst == null && bFirst == null) return 0;
      if (aFirst == null) return 1;
      if (bFirst == null) return -1;
      return aFirst - bFirst;
    });
    var topTrack = rankedTracks[0];
    var secondTrack = rankedTracks[1];
    var gap = (trackPercentages[topTrack] || 0) - (trackPercentages[secondTrack] || 0);
    var hasCloseSecond = gap <= CLOSE_SECOND_GAP
      && (state.tracks[secondTrack] || 0) > 0
      && (categories.interest || 0) >= INTEREST_SUPPORT;

    return {
      categories: categories,
      tracks: state.tracks,
      tracksBoosted: state.tracksBoosted,
      trackPercentages: trackPercentages,
      topTrack: topTrack,
      secondTrack: secondTrack,
      hasCloseSecond: hasCloseSecond,
      rankedTracks: rankedTracks,
      bestStreak: state.bestStreak,
      answeredCount: state.answeredCount,
      log: state.log
    };
  }

  return {
    CATEGORIES: CATEGORIES,
    TRACKS: TRACKS,
    createState: createState,
    registerQuestionMax: registerQuestionMax,
    recordAnswer: recordAnswer,
    recordTimeout: recordTimeout,
    finalize: finalize
  };
})();
