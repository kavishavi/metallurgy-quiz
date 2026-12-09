// GoatCounter scoreboard events for Daily Metallurgy Quiz: fires met/puzzle-win|puzzle-fail
// and met/total-tries/<n> once per finished daily set. Aggregate only: keyed by
// date, no names, no player IDs, no answer text. Read-only: it watches the game's
// own localStorage state (key "metquiz_set_<date>") and never touches game data. The
// bundle already fires quiz-started/quiz-completed; this file adds only the
// scoreboard events. Past-day plays (?date=...) write to a past date's key and are
// never counted here; practice mode (?practice=1) fires nothing.
(function () {
  if (!window.localStorage) return;

  var params = new URLSearchParams(location.search);
  if (params.get('practice') === '1') return; // practice mode: no events

  function today() {
    return new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time (same key the game uses)
  }

  function count(path, title, flag) {
    try {
      if (localStorage.getItem(flag)) return;
      localStorage.setItem(flag, '1');
    } catch (e) {}
    var tries = 0;
    var attempt = function () {
      try {
        var gc = window.goatcounter;
        if (gc && typeof gc.count === 'function') {
          gc.count({ path: path, title: title, event: true });
        } else if (++tries < 40) {
          setTimeout(attempt, 250);
        }
      } catch (e) {}
    };
    attempt();
  }

  function fireScore(name) {
    var dt = today();
    count('met/' + name + '/' + dt, name + ' (' + dt + ')', 'gc_track_met_score_' + name + '_' + dt);
  }
  function doneScore(name) {
    try { return !!localStorage.getItem('gc_track_met_score_' + name + '_' + today()); } catch (e) { return true; }
  }

  var timer = null;
  function check() {
    try {
      var raw = localStorage.getItem('metquiz_set_' + today());
      if (raw) {
        var arr = JSON.parse(raw);
        if (arr && arr.length === 6) {
          var answered = 0;
          for (var i = 0; i < arr.length; i++) { if (arr[i] !== null) answered++; }
          if (answered === arr.length && !doneScore('puzzle-win') && !doneScore('puzzle-fail')) {
            var solved = 0, totalTries = 0;
            for (var j = 0; j < arr.length; j++) {
              if (arr[j] && arr[j].status === 'solved') solved++;
              totalTries += (arr[j] && arr[j].attempts) || 1;
            }
            fireScore(solved === arr.length ? 'puzzle-win' : 'puzzle-fail');
            fireScore('total-tries/' + totalTries);
          }
        }
      }
      if ((doneScore('puzzle-win') || doneScore('puzzle-fail')) && timer) {
        clearInterval(timer);
        timer = null;
      }
    } catch (e) {}
  }

  check();
  timer = setInterval(check, 3000);
})();
