/* ===========================================================================
   DATSU — SHELL
   Builds the header, menu and footer on every page so you only ever have to
   change them in one place. Also kicks off the page-specific rendering.
   =========================================================================== */

(function () {
  var D = window.DATSU;
  var U = D.util;

  /* ------------------------------------------------------------- pieces --- */

  /* A plain dartboard: twenty segment lines, two rings and a bull.
     The segment lines are generated rather than typed out by hand. */
  D.logoSvg = function (size) {
    var s = size || 34;
    var spokes = "";
    for (var i = 0; i < 20; i++) {
      var a = (i * 18 - 81) * Math.PI / 180;
      spokes +=
        '<line x1="' + (50 + 14 * Math.cos(a)).toFixed(1) + '" y1="' + (50 + 14 * Math.sin(a)).toFixed(1) +
        '" x2="' + (50 + 44 * Math.cos(a)).toFixed(1) + '" y2="' + (50 + 44 * Math.sin(a)).toFixed(1) + '"/>';
    }
    return '' +
      '<svg viewBox="0 0 100 100" width="' + s + '" height="' + s + '" aria-hidden="true">' +
      '  <circle cx="50" cy="50" r="47" fill="#1a1d22" stroke="#3a4048" stroke-width="1.5"/>' +
      '  <g stroke="#2e333a" stroke-width="1">' + spokes + '</g>' +
      '  <circle cx="50" cy="50" r="40" fill="none" stroke="#b6564d" stroke-width="4" opacity="0.55"/>' +
      '  <circle cx="50" cy="50" r="23" fill="none" stroke="#5b8f92" stroke-width="4" opacity="0.5"/>' +
      '  <circle cx="50" cy="50" r="9" fill="none" stroke="#b8934f" stroke-width="3"/>' +
      '  <circle cx="50" cy="50" r="3.5" fill="#b6564d"/>' +
      '</svg>';
  };

  D.avatarHtml = function (player, big) {
    var cls = "avatar" + (big ? " avatar-lg" : "");
    if (player.avatar) {
      return '<span class="' + cls + '" style="background:' + U.colourFor(player.id) + '" ' +
        'data-initials="' + U.esc(U.initials(player.name)) + '">' +
        '<img src="' + U.esc(player.avatar) + '" alt="' + U.esc(player.name) + '">' +
        '</span>';
    }
    return '<span class="' + cls + '" style="background:' + U.colourFor(player.id) + '">' +
      U.esc(U.initials(player.name)) + '</span>';
  };

  D.photoHtml = function (photo) {
    var rawSrc = photo.src || "";
    // If a path wasn't prefixed (e.g. just "foo.jpg"), assume it's in assets/img/archive/
    var src = rawSrc.indexOf("/") === -1 ? ("assets/img/archive/" + rawSrc) : rawSrc;
    var escSrc = U.esc(src);
    var cap = U.esc(photo.caption || "");
    var fallback =
      '<div class=\'photo-missing\'>' +
      '<div class=\'big\'>◎</div>' +
      '<div>Photo not added yet — drop a file in at</div>' +
      '<code>' + escSrc + '</code>' +
      '</div>';
    return '<figure class="shot">' +
      '<button type="button" class="shot-btn" data-src="' + escSrc + '" data-cap="' + cap + '" aria-label="View larger image">' +
      '<img src="' + escSrc + '" alt="' + cap + '" loading="lazy" ' +
      'onerror="this.closest(\'.shot\').outerHTML=' + JSON.stringify(fallback).replace(/"/g, "&quot;") + '">' +
      '</button>' +
      (cap ? '<figcaption>' + cap + '</figcaption>' : '') +
      '</figure>';
  };

  /* ------------------------------------------------------------ carousel --- */

  /* A horizontal scroll-snap track. No library, no auto-advance — the
     arrows and dots just scroll the track, and the browser handles swipe
     and momentum for free. Clicking a photo still opens the lightbox,
     because the slides reuse .shot-btn. */
  D.carouselHtml = function (photos, opts) {
    opts = opts || {};
    var list = (photos || []).filter(function (p) { return p && p.src; });
    if (!list.length) return "";

    var id = opts.id || ("car-" + Math.random().toString(36).slice(2, 8));
    var label = opts.label || "Photos";

    var slides = list.map(function (p, i) {
      var rawSrc = p.src || "";
      var src = rawSrc.indexOf("/") === -1 ? ("assets/img/archive/" + rawSrc) : rawSrc;
      var escSrc = U.esc(src);
      var cap = U.esc(p.caption || "");
      var fallback =
        '<div class=\'photo-missing\'>' +
        '<div class=\'big\'>◎</div>' +
        '<div>Photo not added yet — drop a file in at</div>' +
        '<code>' + escSrc + '</code>' +
        '</div>';
      return '<figure class="car-slide" data-index="' + i + '">' +
        '<button type="button" class="shot-btn" data-src="' + escSrc + '" data-cap="' + cap + '" aria-label="View larger image">' +
        '<img src="' + escSrc + '" alt="' + cap + '" loading="' + (i === 0 ? "eager" : "lazy") + '" ' +
        // Replace only the image, not the whole slide — otherwise a missing
        // photo silently removes a slide and the dots stop matching.
        'onerror="this.parentNode.innerHTML=' + JSON.stringify(fallback).replace(/"/g, "&quot;") + '">' +
        '</button>' +
        (cap ? '<figcaption>' + cap + '</figcaption>' : '') +
        '</figure>';
    }).join("");

    var dots = list.map(function (p, i) {
      return '<button type="button" class="car-dot' + (i === 0 ? " is-active" : "") +
        '" data-goto="' + i + '" aria-label="Go to photo ' + (i + 1) + ' of ' + list.length + '"></button>';
    }).join("");

    return '<div class="carousel" id="' + id + '" data-count="' + list.length + '" role="region" aria-label="' + U.esc(label) + '">' +
      '<div class="car-viewport">' +
      '<div class="car-track">' + slides + '</div>' +
      '</div>' +
      (list.length > 1
        ? '<button type="button" class="car-arrow car-prev" aria-label="Previous photo">\u2039</button>' +
          '<button type="button" class="car-arrow car-next" aria-label="Next photo">\u203a</button>' +
          '<div class="car-dots">' + dots + '</div>'
        : '') +
      '</div>';
  };

  /* Wires every carousel on the page. Safe to call more than once — it
     marks each one as wired so a re-render doesn't double-bind. */
  D.wireCarousels = function () {
    var all = document.querySelectorAll(".carousel");
    for (var i = 0; i < all.length; i++) {
      (function (root) {
        if (root.getAttribute("data-wired")) return;
        root.setAttribute("data-wired", "1");

        var track = root.querySelector(".car-track");
        var dots = root.querySelectorAll(".car-dot");
        var count = Number(root.getAttribute("data-count")) || 0;
        if (!track || count < 2) return;

        // The index we last moved to. Scroll events are the source of truth
        // for swipes, but they don't fire reliably everywhere (headless
        // browsers, some embedded webviews), so button and dot clicks set
        // this directly and the UI updates without waiting for a scroll.
        var index = 0;

        function current() {
          var w = track.clientWidth || 1;
          return Math.round(track.scrollLeft / w);
        }

        function paint(idx) {
          index = Math.max(0, Math.min(count - 1, idx));
          for (var d = 0; d < dots.length; d++) {
            dots[d].classList.toggle("is-active", d === index);
          }
          var prev = root.querySelector(".car-prev");
          var next = root.querySelector(".car-next");
          if (prev) prev.disabled = index <= 0;
          if (next) next.disabled = index >= count - 1;
        }

        function goTo(n) {
          var w = track.clientWidth || 1;
          var clamped = Math.max(0, Math.min(count - 1, n));
          paint(clamped);
          track.scrollTo({ left: clamped * w, behavior: "smooth" });
        }

        var prevBtn = root.querySelector(".car-prev");
        var nextBtn = root.querySelector(".car-next");
        if (prevBtn) prevBtn.addEventListener("click", function () { goTo(index - 1); });
        if (nextBtn) nextBtn.addEventListener("click", function () { goTo(index + 1); });

        for (var d = 0; d < dots.length; d++) {
          dots[d].addEventListener("click", function (e) {
            goTo(Number(e.currentTarget.getAttribute("data-goto")));
          });
        }

        // A swipe moves the track without going through goTo, so follow the
        // scroll position too — but only when it disagrees with what we
        // already painted, otherwise a smooth scroll fights the buttons.
        var raf = null;
        function onScroll() {
          if (raf) return;
          raf = requestAnimationFrame(function () {
            raf = null;
            var idx = current();
            if (idx !== index) paint(idx);
          });
        }
        track.addEventListener("scroll", onScroll, { passive: true });

        // Arrow keys when the track has focus
        track.setAttribute("tabindex", "0");
        track.addEventListener("keydown", function (e) {
          if (e.key === "ArrowLeft") { e.preventDefault(); goTo(index - 1); }
          if (e.key === "ArrowRight") { e.preventDefault(); goTo(index + 1); }
        });

        paint(0);
      })(all[i]);
    }
  };

  /* ------------------------------------------------------------- header --- */

  /* The nav is a function of the two switches rather than a fixed list, so
     the bracket page can call itself "The Bracket" once the league is done,
     or "Tournament" while a one-day event is on. */
  function navItems() {
    var tournament = D.isTournament();
    var playoffs = D.phase() === "playoffs";
    return [
      { href: "index.html", label: "Home", page: "home" },
      { href: "league.html", label: "League Table", page: "league" },
      {
        href: "playoffs.html",
        label: tournament ? "Tournament" : (playoffs ? "The Bracket" : "Playoffs"),
        page: "playoffs"
      },
      { href: "stats.html", label: "Stats &amp; Records", page: "stats" },
      { href: "players.html", label: "Players", page: "players" }
    ];
  }

  /* The three once-in-a-while pages live under "More" so the top bar
     stays short. */
  function moreItems() {
    return [
      { href: "submit.html", label: "Submit a result", page: "submit" },
      { href: "photos.html", label: "Send a photo", page: "photos" },
      { href: "join.html", label: "Join us", page: "join" }
    ];
  }

  function buildHeader(current) {
    var cfg = D.config;
    var links = navItems().map(function (n) {
      // Labels are written just above, so they are trusted HTML
      return '<a href="' + n.href + '"' + (n.page === current ? ' class="active"' : '') + '>' +
        n.label + '</a>';
    }).join("");

    var archiveLinks = (D.archiveVisible ? D.archiveVisible() : (D.archive || [])).filter(function (a) {
      return D.isArchivePopulated ? D.isArchivePopulated(a) : ((a.photos && a.photos.length) || (a.results && a.results.length));
    }).map(function (a) {
      return '<a href="season.html?s=' + encodeURIComponent(a.id) + '">' +
        U.esc(a.name) + ' <span class="dd-type">· ' + U.esc(a.type) + '</span></a>';
    }).join("");

    var archiveMenu =
      '<div class="has-dropdown">' +
      '  <a href="archive.html"' + (current === "archive" || current === "season" ? ' class="active"' : '') + '>Archive ▾</a>' +
      '  <div class="dropdown">' +
      '    <a href="archive.html"><strong>All past results</strong></a>' +
      archiveLinks +
      '  </div>' +
      '</div>';

    return '' +
      '<div class="header-inner">' +
      '  <a class="brand" href="index.html">' + D.logoSvg(34) +
      '    <span class="brand-text">' + U.esc(cfg.leagueShortName) + '</span>' +
      '  </a>' +
      '  <button class="nav-toggle" id="navToggle" aria-expanded="false" aria-controls="mainNav">MENU</button>' +
      '  <nav class="nav" id="mainNav">' + links + archiveMenu +
      '  <div class="has-dropdown">' +
      '    <a href="join.html"' + (current === "submit" || current === "photos" || current === "join" ? ' class="active"' : '') + '>More \u25be</a>' +
      '    <div class="dropdown">' +
      moreItems().map(function (m) {
        return '<a href="' + m.href + '">' + m.label + '</a>';
      }).join("") +
      '    </div>' +
      '  </div>' +
      '</nav>' +
      '</div>';
  }

  function buildFooter() {
    var cfg = D.config;
    var quip = cfg.quips[Math.floor(Math.random() * cfg.quips.length)];
    return '' +
      '<div class="wrap">' +
      '  <div class="footer-grid">' +
      '    <div>' +
      '      <h4>' + U.esc(cfg.leagueName) + '</h4>' +
      '      <p class="muted tiny">' + U.esc(cfg.tagline) + '</p>' +
      '    </div>' +
      '    <div>' +
      '      <h4>Where</h4>' +
      '      <ul>' +
      '        <li>' + U.esc(cfg.venue.name) + '</li>' +
      '        <li class="muted tiny">' + U.esc(cfg.venue.nameJa) + '</li>' +
      '        <li class="muted tiny">' + U.esc(cfg.venue.address) + '</li>' +
      '        <li><a href="' + U.esc(cfg.venue.mapsUrl) + '" target="_blank" rel="noopener">Open in Maps →</a></li>' +
      '      </ul>' +
      '    </div>' +
      '    <div>' +
      '      <h4>Quick links</h4>' +
      '      <ul>' +
      '        <li><a href="league.html">League table</a></li>' +
      '        <li><a href="league.html#season-stats">Season stats &amp; highs</a></li>' +
      '        <li><a href="playoffs.html">' +
      (D.isTournament() ? "Tournament bracket" : (D.phase() === "playoffs" ? "The bracket" : "Playoff picture")) +
      '</a></li>' +
      '        <li><a href="stats.html">Overall career stats</a></li>' +
      '        <li><a href="archive.html">The archive</a></li>' +
      '        <li><a href="submit.html">Submit a result</a></li>' +
      '        <li><a href="photos.html">Send a photo</a></li>' +
      '        <li><a href="join.html">How to join</a></li>' +
      '      </ul>' +
      '    </div>' +
      '  </div>' +
      '  <p class="quip">' + U.esc(quip) + '</p>' +
      '  <p class="copyright">Made in Takadanobaba. Soft tip, DARTSLIVE.</p>' +
      '</div>';
  }

  /* ----------------------------------------------------------- lightbox --- */

  function wireLightbox() {
    var modal = document.getElementById("datsu-lightbox");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "datsu-lightbox";
      modal.className = "lightbox";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-hidden", "true");
      modal.innerHTML =
        '<div class="lightbox-backdrop"></div>' +
        '<div class="lightbox-dialog">' +
        '  <button type="button" class="lightbox-close" aria-label="Close image">&times;</button>' +
        '  <div class="lightbox-img-wrap">' +
        '    <img class="lightbox-img" src="" alt="">' +
        '  </div>' +
        '  <p class="lightbox-cap"></p>' +
        '</div>';
      document.body.appendChild(modal);

      function close() {
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("lightbox-locked");
      }

      modal.addEventListener("click", function (e) {
        if (e.target.closest(".lightbox-close") || e.target.classList.contains("lightbox-backdrop")) {
          close();
        }
      });

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && modal.classList.contains("open")) close();
      });
    }

    document.addEventListener("click", function (e) {
      var btn = e.target.closest(".shot-btn");
      if (!btn) return;
      var src = btn.getAttribute("data-src");
      var cap = btn.getAttribute("data-cap") || "";
      var imgEl = modal.querySelector(".lightbox-img");
      var capEl = modal.querySelector(".lightbox-cap");
      imgEl.src = src;
      imgEl.alt = cap;
      capEl.textContent = cap;
      capEl.style.display = cap ? "block" : "none";
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("lightbox-locked");
    });
  }

  /* ------------------------------------------------------ player glimpse --- */
  /* A quick popup for one player's current season: shows their completed
     games (win/loss + score, colour coded) first, then whoever's left in
     their group that they haven't played yet, greyed out at the bottom.
     Only wired up where pages opt in by marking a name with the
     "player-cell-link" class (see playerCellHtml() in pages.js).         */

  function glimpseRowHtml(row, kind) {
    var opp = row.opponent;
    var oppName = (opp.flag ? U.esc(opp.flag) + " " : "") + U.esc(opp.name);
    var badge, dateHtml;

    if (kind === "upcoming") {
      badge = '<span class="glimpse-badge upcoming">UPCOMING</span>';
      dateHtml = '<span class="glimpse-date muted">Not yet played</span>';
    } else if (kind === "forfeit") {
      badge = '<span class="glimpse-badge forfeit">FORFEIT</span>';
      dateHtml = '<span class="glimpse-date' + (row.date ? '' : ' muted') + '">' +
        (row.date ? U.esc(U.date ? U.date(row.date) : row.date) : "Forfeit") + '</span>';
    } else {
      var tag = kind === "win" ? "WIN" : "LOSS";
      badge = '<span class="glimpse-badge ' + kind + '">' + tag + " " + row.mine + "\u2013" + row.theirs + '</span>';
      dateHtml = '<span class="glimpse-date' + (row.date ? '' : ' muted') + '">' +
        (row.date ? U.esc(U.date ? U.date(row.date) : row.date) : "Forfeit") + '</span>';
    }

    var metaTags = "";
    if (row.roundLabel) {
      var tagCls = row.roundTier === "early" ? "early-tag" : "regal-tag";
      var tagIcon = row.roundTier === "early" ? "" : "👑 ";
      metaTags += '<span class="' + tagCls + '">' + tagIcon + U.esc(row.roundLabel) + '</span>';
    } else if (row.competition) {
      metaTags += '<span class="glimpse-comp-tag">' + U.esc(row.competition) + '</span>';
    }

    var statsHtml = "";
    if (row.legs && row.legs.length) {
      var pills = row.legs.map(function (leg) {
        if (leg.myStat === null) return "";
        var val = U.num(leg.myStat, leg.isCricket ? 2 : 1) + " " + leg.unit;
        var oppVal = (leg.oppStat !== null) ? ' <span class="muted">(' + U.num(leg.oppStat, leg.isCricket ? 2 : 1) + ')</span>' : '';
        return '<span class="glimpse-stat-pill' + (leg.iWon ? ' leg-won' : '') + '">' +
          U.esc(leg.game) + ': <strong>' + val + '</strong>' + oppVal + '</span>';
      }).filter(Boolean).join(" ");

      if (pills) statsHtml = '<div class="glimpse-row-stats">' + pills + '</div>';
    }

    var rowCls = "glimpse-row" + (row.isPlayoff ? " is-playoff" : "") + (metaTags || statsHtml ? " has-stats" : "");

    return '<div class="' + rowCls + '">' +
      '<div class="glimpse-row-main">' +
      badge +
      '<span class="glimpse-opp">v. ' + oppName + '</span>' +
      dateHtml +
      '</div>' +
      ((metaTags || statsHtml) ? ('<div class="glimpse-row-meta">' + metaTags + statsHtml + '</div>') : '') +
      '</div>';
  }

  function glimpseContentHtml(pid, isCareer) {
    var g = isCareer && D.playerCareerGlimpse
      ? D.playerCareerGlimpse(pid)
      : D.playerSeasonGlimpse(pid);
    var p = g.player, rec = g.record;

    /* The headline is the league record, the same number the league table
       shows. Playoff results sit beside it rather than being mixed in. */
    var headWon = isCareer ? rec.won : rec.leagueWon;
    var headLost = isCareer ? rec.lost : rec.leagueLost;
    var headLegsFor = isCareer ? rec.legsFor : rec.leagueLegsFor;
    var headLegsAgainst = isCareer ? rec.legsAgainst : rec.leagueLegsAgainst;
    var recordLine = (headWon || headLost)
      ? '<strong>' + headWon + 'W\u2013' + headLost + 'L</strong> \u00b7 ' +
        headLegsFor + '\u2013' + headLegsAgainst + ' legs'
      : 'No matches played yet';
    if (rec.playoffWon || rec.playoffLost) {
      recordLine += ' \u00b7 <span class="muted">playoffs ' +
        rec.playoffWon + '\u2013' + rec.playoffLost + '</span>';
    }

    var prefix = isCareer ? 'All-Time Career \u00b7 ' : (p.group && p.group !== "?" ? 'Group ' + U.esc(p.group) + ' \u00b7 ' : '');
    var sub = prefix + recordLine;

    var sectionTitle = isCareer ? "Career match history" : "Completed matches";
    var completedHtml = g.completed.length
      ? g.completed.map(function (row) {
          var kind = (row.isForfeit && row.forfeitedPlayerId === pid)
            ? "forfeit"
            : (row.win ? "win" : "loss");
          return glimpseRowHtml(row, kind);
        }).join("")
      : '<p class="muted tiny">No matches played yet ' + (isCareer ? 'on record.' : 'this season.') + '</p>';

    var upcomingHtml = (g.upcoming && g.upcoming.length)
      ? '<div class="glimpse-section-label">Yet to play</div>' +
        g.upcoming.map(function (row) { return glimpseRowHtml(row, "upcoming"); }).join("")
      : "";

    /* Head-to-head across every competition. New data, old rows: reads
       D.allMatchesEver() through D.headToHead() in core.js. */
    var h2h = D.headToHead ? D.headToHead(pid) : [];
    var h2hHtml = h2h.length
      ? '<div class="glimpse-section-label">Head to head \u00b7 all competitions</div>' +
        '<div class="h2h-list">' +
        h2h.slice(0, 8).map(function (h) {
          var cls = h.won > h.lost ? " is-up" : (h.won < h.lost ? " is-down" : "");
          return '<div class="h2h-row">' +
            '<span class="h2h-name">' + (h.opponent.flag ? U.esc(h.opponent.flag) + ' ' : '') +
            U.esc(h.opponent.name) + '</span>' +
            '<span class="h2h-rec' + cls + '">' + h.won + '\u2013' + h.lost + '</span>' +
            '</div>';
        }).join("") +
        '</div>'
      : "";

    return {
      avatar: D.avatarHtml(p, true),
      name: (p.flag ? U.esc(p.flag) + " " : "") + U.esc(p.name),
      sub: sub,
      body: '<div class="glimpse-section-label">' + sectionTitle + ' (' + g.completed.length + ')</div>' + completedHtml + upcomingHtml + h2hHtml +
        '<a class="glimpse-profile-link" href="players.html#p-' + encodeURIComponent(pid) + '">Full profile \u2192</a>'
    };
  }

  /* The star button paints its own state: filled gold star = "that's me". */
  function paintStarButton(btn, pid) {
    if (!btn) return;
    var on = D.isStarred(pid);
    btn.setAttribute("data-star", pid || "");
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.textContent = on ? "\u2605" : "\u2606";
    btn.title = on ? "Stop marking this player" : "Mark as your player";
    btn.setAttribute("aria-label", on ? "Stop marking this player" : "Mark as your player");
  }

  /* Re-draw the bits a star change affects: the current page's tables and
     the open popup's star button. The popup itself stays open. */
  function refreshStarUi() {
    var page = document.body.getAttribute("data-page") || "";
    if (D.pages && typeof D.pages[page] === "function" && (page === "league" || page === "home" || page === "players" || page === "stats")) {
      try { D.pages[page](); } catch (err) { console.error("[DATSU] Couldn't refresh after star:", err); }
    }
    var modal = document.getElementById("datsu-glimpse");
    var btn = modal && modal.querySelector("#glimpse-star");
    if (btn && btn.getAttribute("data-star")) paintStarButton(btn, btn.getAttribute("data-star"));
  }

  /* One handler for every star: the popup button and the players-page cards. */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-star]") : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    var pid = btn.getAttribute("data-star");
    if (!pid) return;
    D.setStarred(D.isStarred(pid) ? "" : pid);
    refreshStarUi();
  });

  function wireGlimpseModal() {
    var modal = document.getElementById("datsu-glimpse");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "datsu-glimpse";
      modal.className = "glimpse-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-hidden", "true");
      modal.innerHTML =
        '<div class="glimpse-backdrop"></div>' +
        '<div class="glimpse-dialog">' +
        '  <button type="button" class="glimpse-close" aria-label="Close">&times;</button>' +
        '  <div class="glimpse-head">' +
        '    <div class="glimpse-avatar"></div>' +
        '    <div>' +
        '      <div class="glimpse-name"></div>' +
        '      <div class="glimpse-sub"></div>' +
        '    </div>' +
        '    <button type="button" class="glimpse-star" id="glimpse-star" aria-pressed="false"></button>' +
        '  </div>' +
        '  <div class="glimpse-body"></div>' +
        '</div>';
      document.body.appendChild(modal);

      function close() {
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("lightbox-locked");
      }

      modal.addEventListener("click", function (e) {
        if (e.target.closest(".glimpse-close") || e.target.classList.contains("glimpse-backdrop")) {
          close();
        }
      });

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && modal.classList.contains("open")) close();
      });
    }

    document.addEventListener("click", function (e) {
      var btn = e.target.closest(".player-cell-link");
      if (!btn || !D.playerSeasonGlimpse) return;
      var pid = btn.getAttribute("data-player-id");
      if (!pid) return;

      var page = document.body.getAttribute("data-page") || "";
      var isCareer = (page === "stats");
      var c = glimpseContentHtml(pid, isCareer);
      modal.querySelector(".glimpse-avatar").innerHTML = c.avatar;
      modal.querySelector(".glimpse-name").innerHTML = c.name;
      modal.querySelector(".glimpse-sub").innerHTML = c.sub;
      modal.querySelector(".glimpse-body").innerHTML = c.body;
      paintStarButton(modal.querySelector("#glimpse-star"), pid);
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("lightbox-locked");
    });
  }

  /* --------------------------------------------------------------- boot --- */

  function wireNav() {
    var btn = document.getElementById("navToggle");
    var nav = document.getElementById("mainNav");
    if (!btn || !nav) return;

    function setOpen(open) {
      nav.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    }

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      setOpen(!nav.classList.contains("open"));
    });

    // A tap on a link, a tap outside the menu, or Escape closes it.
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("click", function (e) {
      if (!nav.classList.contains("open")) return;
      if (e.target.closest("#mainNav") || e.target.closest("#navToggle")) return;
      setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) setOpen(false);
    });
  }

  /* If the Google Sheet couldn't be reached, the pages fall back to the
     local data files. Better than a blank page — but it must not pass
     itself off as live data. One quiet line at the top, with a retry. */
  function showDataBanner() {
    var existing = document.getElementById("data-banner");
    if (D.dataSource !== "local-fallback") {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (existing) return;
    var bar = document.createElement("div");
    bar.id = "data-banner";
    bar.className = "data-banner";
    bar.setAttribute("role", "status");
    bar.innerHTML = '<div class="wrap">' +
      '<span>Live results didn\u2019t load \u2014 showing saved data.</span> ' +
      '<button type="button" class="data-banner-btn">Try again</button>' +
      '</div>';
    document.body.insertBefore(bar, document.body.firstChild);
    var btn = bar.querySelector(".data-banner-btn");
    if (btn) btn.addEventListener("click", function () { window.location.reload(); });
  }

  function render() {
    var page = document.body.getAttribute("data-page") || "";
    var header = document.getElementById("site-header");
    var footer = document.getElementById("site-footer");
    if (header) header.innerHTML = buildHeader(page);
    if (footer) footer.innerHTML = buildFooter();
    wireNav();
    showDataBanner();
    wireLightbox();
    wireGlimpseModal();

    document.title = (document.body.getAttribute("data-title") || "") +
      " · " + D.config.leagueShortName;

    if (D.pages && typeof D.pages[page] === "function") {
      try { D.pages[page](); }
      catch (err) { console.error("[DATSU] Problem rendering the " + page + " page:", err); }
    }

    /* Deep links: players.html#p-<id> (shared in LINE, usually) jumps to that
       player's card and lights it up. The card only exists after the page
       renders, so the browser's own :target can't be relied on here. */
    if (/^#p-/.test(location.hash || "")) {
      var linked = document.getElementById(location.hash.slice(1));
      if (linked) {
        linked.classList.add("is-target");
        if (linked.scrollIntoView) linked.scrollIntoView({ block: "center" });
      }
    }
  }

  /* A failed avatar image falls back to the player's initials. One
     delegated listener instead of an inline onerror on every <img>. */
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (!t || t.tagName !== "IMG") return;
    var holder = t.parentNode;
    if (holder && holder.classList && holder.classList.contains("avatar")) {
      holder.textContent = holder.getAttribute("data-initials") || "";
    }
  }, true);

  function start() {
    D.loadFromSheet().then(render, render);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
