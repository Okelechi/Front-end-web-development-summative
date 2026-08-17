/* =========================================================================
   timer.js — a small reusable countdown timer.
   Used for the quiz's overall time budget. Built directly on
   setInterval / clearInterval per the brief (no external timer libraries).

   Visual states:
     onWarn   — remaining time has crossed the warning threshold (default 60s)
     onDanger — remaining time has crossed the danger threshold (default 15s)
     onExpire — remaining hits zero; the caller locks the quiz and submits
   ========================================================================= */

function AlchemyTimer(totalSeconds, callbacks) {
  callbacks = callbacks || {};
  var remaining = totalSeconds;
  var intervalId = null;
  var warnThreshold = callbacks.warnAt || 60;
  var dangerThreshold = callbacks.dangerAt || 15;
  var hasWarned = false;
  var hasDanger = false;

  function formatTime(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function tick() {
    remaining -= 1;

    if (!hasWarned && remaining <= warnThreshold && remaining > 0) {
      hasWarned = true;
      if (callbacks.onWarn) callbacks.onWarn(remaining);
    }

    if (!hasDanger && remaining <= dangerThreshold && remaining > 0) {
      hasDanger = true;
      if (callbacks.onDanger) callbacks.onDanger(remaining);
    }

    if (remaining <= 0) {
      remaining = 0;
      stop();
      if (callbacks.onTick) callbacks.onTick(remaining, formatTime(remaining));
      if (callbacks.onExpire) callbacks.onExpire();
      return;
    }

    if (callbacks.onTick) callbacks.onTick(remaining, formatTime(remaining));
  }

  function start() {
    if (intervalId) return;
    if (callbacks.onTick) callbacks.onTick(remaining, formatTime(remaining));
    intervalId = setInterval(tick, 1000);
  }

  function stop() {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function getRemainingSeconds() { return remaining; }

  return {
    start: start,
    stop: stop,
    getRemainingSeconds: getRemainingSeconds,
    formatTime: formatTime
  };
}
