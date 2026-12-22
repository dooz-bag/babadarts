/* ===========================================================================
   DATSU — LIVE PAGE (final night poster)
   ---------------------------------------------------------------------------
   The hidden stream page (live.html). Not in the nav, carries a noindex tag —
   the URL is the key. Deliberately simple: a poster, the player, and a
   tale-of-the-tape worked out from the same numbers as the rest of the site.

   All the switches live in data/config.js under `live` (see docs/LIVE.md).
   Nothing here talks to a server: the page only ever renders.
   =========================================================================== */

(function () {
  var D = window.DATSU;
  var U = D.util;

  function $(id) { return document.getElementById(id); }
  function set(id, html) { var el = $(id); if (el) el.innerHTML = html; }

  function cfg() { return (D.config && D.config.live) || {}; }

  /* ---------------------------------------------------------- little bits --- */

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function kickoffMs(c) {
    if (!c.kickoff) return 0;
    var t = Date.parse(c.kickoff);
    return isNaN(t) ? 0 : t;
  }

  function embedKind(c) {
    if (c.youtubeId) return "youtube";
    if (c.videoId && c.customer) return "cloudflare";
    return "";
  }

  // Strip anything that isn't part of an ID. Keeps a typo'd quote in
  // config.js from turning into broken HTML.
  function safeId(s) { return String(s || "").replace(/[^A-Za-z0-9_-]/g, ""); }

  function statusBadge(cls, strong, span) {
    return '<div class="status-badge ' + cls + '">' +
      '<span class="status-dot"></span>' +
      '<span class="status-text"><strong>' + U.esc(strong) + '</strong>' +
      '<span>' + U.esc(span) + '</span></span>' +
      '</div>';
  }

  function bigCountdown(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var d = Math.floor(s / 86400);
    var h = Math.floor((s % 86400) / 3600);
    var m = Math.floor((s % 3600) / 60);
    var sec = s % 60;
    return (d > 0 ? d + "d " : "") + pad(h) + ":" + pad(m) + ":" + pad(sec);
  }

  function shortCountdown(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var d = Math.floor(s / 86400);
    var h = Math.floor((s % 86400) / 3600);
    var m = Math.floor((s % 3600) / 60);
    if (d > 0) return "in " + d + "d " + pad(h) + "h";
    if (h > 0) return "in " + h + "h " + pad(m) + "m";
    return "in " + m + "m " + pad(s % 60) + "s";
  }

  // "Wed 23 Dec" + "19:00" for the poster kicker
  function whenParts(c) {
    var t = kickoffMs(c);
    if (!t) return { day: "", time: "" };
    var d = new Date(t);
    var days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return {
      day: days[d.getDay()] + " " + d.getDate() + " " + months[d.getMonth()],
      time: pad(d.getHours()) + ":" + pad(d.getMinutes())
    };
  }

  function whenLong(c) {
    var t = kickoffMs(c);
    if (!t) return "";
    var d = new Date(t);
    var days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    var months = ["January", "February", "March", "April", "May", "June", "July",
      "August", "September", "October", "November", "December"];
    return days[d.getDay()] + " " + d.getDate() + " " + months[d.getMonth()] +
      ", " + d.getHours() + ":" + pad(d.getMinutes());
  }

  /* ------------------------------------------------------------ THE POSTER --- */

  function finalists() {
    try {
      var rounds = D.playoffBracket && D.playoffBracket();
      if (!rounds || !rounds.length) return null;
      var last = rounds[rounds.length - 1];
      var t = last.ties && last.ties[0];
      if (!t || !t.home || !t.away) return null;
      if (!t.home.id || !t.away.id || t.home.pending || t.away.pending) return null;
      return {
        home: D.player(t.home.id), away: D.player(t.away.id),
        homeSeed: t.home.label || "", awaySeed: t.away.label || "",
        label: last.name, format: last.format
      };
    } catch (e) {
      return null;
    }
  }

  function cornerHtml(player, seed, side) {
    var p = player || {};
    return '<div class="live-corner is-' + side + '">' +
      '<span class="live-corner-flag">' + U.esc(p.flag || "") + '</span>' +
      '<span class="live-corner-name">' + U.esc(p.name || "TBC") + '</span>' +
      (seed ? '<span class="live-corner-seed">' + U.esc(seed) + '</span>' : '') +
      '<span class="live-corner-bar" aria-hidden="true"></span>' +
      '</div>';
  }

  function renderBout(f) {
    if (!f) { set("live-bout", ""); return; }
    set("live-bout",
      cornerHtml(f.home, f.homeSeed, "red") +
      '<div class="live-vs" aria-hidden="true">vs</div>' +
      cornerHtml(f.away, f.awaySeed, "blue"));
  }

  /* ------------------------------------------------------------ THE TAPE --- */

  function record(s) { return s.won + "\u2013" + s.lost; }

  function h2h(homeId, awayId) {
    var list = (D.headToHead && D.headToHead(homeId)) || [];
    for (var i = 0; i < list.length; i++) if (list[i].opponent && list[i].opponent.id === awayId) return list[i];
    return null;
  }

  function tapeRow(label, a, b, aBetter, bBetter) {
    return '<div class="tape-row">' +
      '<span class="tape-val is-left' + (aBetter ? " is-better" : "") + '">' + a + '</span>' +
      '<span class="tape-label">' + U.esc(label) + '</span>' +
      '<span class="tape-val is-right' + (bBetter ? " is-better" : "") + '">' + b + '</span>' +
      '</div>';
  }

  function renderTape(f) {
    if (!f) { set("live-tape", ""); return; }

    // League + playoffs combined — this is the final night tape.
    var statsFn = D.statsForSeasonAll || D.statsFor;
    var A = statsFn(f.home.id);
    var B = statsFn(f.away.id);
    var rows = "";

    // Season (league) record
    rows += tapeRow("Season", record(A), record(B),
      A.played && B.played && A.won > B.won, B.played && A.played && B.won > A.won);

    // Averages — only shown when both players actually have one
    function numRow(label, av, bv, dp) {
      if (av === null || bv === null) return "";
      return tapeRow(label, U.num(av, dp), U.num(bv, dp), av > bv, bv > av);
    }
    rows += numRow("01 avg", A.ppd, B.ppd, 2);
    rows += numRow("Cricket avg", A.mpr, B.mpr, 2);
    rows += numRow("\u30c0\u30fc\u30c4 Index", A.index, B.index, 1);

    // Head to head, all competitions
    var h = h2h(f.home.id, f.away.id);
    if (h && (h.won || h.lost)) {
      rows += tapeRow("Head to head", h.won + "\u2013" + h.lost, h.lost + "\u2013" + h.won, h.won > h.lost, h.lost > h.won);
    } else {
      rows += tapeRow("Head to head", "\u2013", "\u2013", false, false);
    }

    set("live-tape",
      '<p class="live-tape-head">The stats this season</p>' +
      '<div class="tape-row tape-row-names">' +
      '<span class="tape-name is-left">' + U.esc((f.home && f.home.name) || "") + '</span>' +
      '<span class="tape-label"></span>' +
      '<span class="tape-name is-right">' + U.esc((f.away && f.away.name) || "") + '</span>' +
      '</div>' + rows);
  }

  /* --------------------------------------------------------------- STAGE ---
     Four states: off / setup / pre (countdown) / player. The stage is only
     re-written when the state changes, otherwise the iframe would reload
     every second. The countdown number is patched separately.             */

  function stateKey(c) {
    if (c.enabled === false) return "off";
    if (!embedKind(c)) return "setup";
    var t = kickoffMs(c);
    if (t && Date.now() < t) return "pre";
    return "player";
  }

  function playerHtml(c) {
    var title = U.esc(c.title || "Live stream");
    if (embedKind(c) === "youtube") {
      return '<div class="live-stage">' +
        '<iframe src="https://www.youtube.com/embed/' + safeId(c.youtubeId) + '?rel=0&modestbranding=1" ' +
        'title="' + title + '" ' +
        'allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" ' +
        'allowfullscreen></iframe>' +
        '</div>';
    }
    return '<div class="live-stage">' +
      '<iframe src="https://customer-' + safeId(c.customer) + '.cloudflarestream.com/' + safeId(c.videoId) + '/iframe?autoplay=true" ' +
      'title="' + title + '" ' +
      'allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;" ' +
      'allowfullscreen></iframe>' +
      '</div>';
  }

  function stageHtml(c, state) {
    if (state === "player") return playerHtml(c);

    var art = '<div class="live-offair-art">' + D.logoSvg(96) + '</div>';

    if (state === "off") {
      return '<div class="live-stage"><div class="live-offair">' + art +
        '<p class="live-offair-title">Nothing on the board tonight</p>' +
        '<p class="live-offair-sub">The stream is having a night off. ' +
        'The <a href="league.html">league table</a> is still here though.</p>' +
        '</div></div>';
    }

    if (state === "setup") {
      return '<div class="live-stage"><div class="live-offair">' + art +
        '<p class="live-offair-title">No stream wired up yet</p>' +
        '<p class="live-offair-sub">When there is a feed to watch, it lands right here. ' +
        'On league night, the link is in LINE.</p>' +
        '</div></div>';
    }

    // "pre" — the countdown
    var left = Math.max(0, kickoffMs(c) - Date.now());
    return '<div class="live-stage"><div class="live-offair">' +
      '<p class="eyebrow">First dart in</p>' +
      '<div class="live-count" id="live-count">' + bigCountdown(left) + '</div>' +
      '<p class="live-offair-sub">' + U.esc(whenLong(c)) + ' \u2014 this page starts playing by itself.</p>' +
      '</div></div>';
  }

  var lastStageKey = "";
  var lastBadge = "";

  function tick() {
    var c = cfg();
    var state = stateKey(c);

    if (state !== lastStageKey) {
      lastStageKey = state;
      set("live-stage", stageHtml(c, state));
    }

    var badge;
    if (state === "off") {
      badge = statusBadge("is-off", "Not on air", "No stream tonight");
    } else if (state === "setup") {
      badge = "";
    } else if (state === "pre") {
      var left = Math.max(0, kickoffMs(c) - Date.now());
      badge = statusBadge("is-playoffs", "First dart", shortCountdown(left));
      var clock = $("live-count");
      if (clock) clock.textContent = bigCountdown(left);
    } else {
      badge = statusBadge("is-on is-live", "On air", "Live from " + ((D.config.venue && D.config.venue.name) || "the HUB"));
    }
    if (badge !== lastBadge) {
      lastBadge = badge;
      set("live-status", badge);
    }
  }

  /* ---------------------------------------------------------------- BOOT --- */

  var liveTimer = null;

  D.pages.live = function () {
    var c = cfg();

    var titleEl = $("live-title");
    if (titleEl && c.title) titleEl.textContent = c.title;
    var blurbEl = $("live-blurb");
    if (blurbEl && c.blurb) blurbEl.textContent = c.blurb;

    var m = whenParts(c);
    var whenEl = $("live-when");
    if (whenEl) whenEl.textContent = (m.day ? m.day + " \u00b7 " : "") + (m.time ? "First dart " + m.time : "Final night");

    var f = finalists();
    renderBout(f);
    renderTape(f);

    tick();
    if (liveTimer) clearInterval(liveTimer);
    liveTimer = setInterval(tick, 1000);
  };
})();
