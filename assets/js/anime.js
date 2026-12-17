/* Archive OS — AnimeVietSub main app: hero, library, album, detail
   Page logic ported from archive-web/assets/js/pages.js + app.js. */
(function (A) {
  "use strict";

  const U = A.util;
  const esc = U.esc;
  const icon = A.ui.icon;
  const timers = [];

  let host = null;       // #appHost
  let scrollEl = null;   // .acontent scroll surface
  let current = { route: "dashboard", arg: null };
  let mounted = false;
  let chrome = true;     // macOS shell draws the sidebar; classic mode doesn't

  function clearTimers() {
    while (timers.length) clearInterval(timers.pop());
  }

  /* ---------------- routes ---------------- */

  const ROUTES = {
    dashboard: () => dashboard(),
    collection: () => libraryPage("collection"),
    watching: () => libraryPage("watching"),
    completed: () => libraryPage("completed"),
    plan: () => libraryPage("plan"),
    favorites: () => libraryPage("favorites"),
    anime: (id) => detail(id),
    series: (key) => seriesPage(key),
  };

  function parseHash() {
    const raw = String(location.hash || "").replace(/^#\/?/, "");
    const clean = raw.split("?")[0];
    const parts = clean.split("/").filter(Boolean);
    if (!parts.length) return { route: "dashboard", arg: null };
    const route = ROUTES[parts[0]] ? parts[0] : "dashboard";
    return { route, arg: parts[1] || null };
  }

  function navigate(path) {
    if (location.hash === "#/" + path) {
      render(true);
      return;
    }
    location.hash = "#/" + path;
  }

  /* ---------------- watch links: embed when the host allows framing ---------------- */

  function watchInfo(url) {
    /* animevietsub changes domains — open the current one set in Settings. */
    if (A.settings && A.settings.rewriteAvsUrl) url = A.settings.rewriteAvsUrl(url);
    let u;
    try { u = new URL(String(url)); } catch (_) { return { mode: "external", host: "web", url: url }; }
    const host = u.hostname.replace(/^www\./i, "").toLowerCase();
    const hostWithDot = "." + host;
    const blocked = host.indexOf("animevietsub") !== -1 || /(^|\.)netflix\.com$/.test(host) ||
      /(^|\.)crunchyroll\.com$/.test(host) || /(^|\.)bilibili\.(tv|com)$/.test(host);
    let embed = "";
    if (!blocked && /^https?:$/.test(u.protocol)) {
      let m;
      if (/(^|\.)youtube\.com$/.test(host) || hostWithDot === ".youtube-nocookie.com") {
        const v = u.searchParams.get("v");
        if (u.pathname.indexOf("/embed/") === 0) embed = u.href;
        else if (v) embed = "https://www.youtube.com/embed/" + encodeURIComponent(v);
      } else if (host === "youtu.be") {
        const id = u.pathname.split("/").filter(Boolean)[0];
        if (id) embed = "https://www.youtube.com/embed/" + encodeURIComponent(id);
      } else if (host === "drive.google.com") {
        m = u.pathname.match(/\/file\/d\/([^/]+)/);
        if (m) embed = "https://drive.google.com/file/d/" + m[1] + "/preview";
      } else if (/(^|\.)dailymotion\.com$/.test(host)) {
        m = u.pathname.match(/\/video\/([^/_]+)/);
        if (m) embed = "https://www.dailymotion.com/embed/video/" + m[1];
      } else if (host === "vimeo.com" || host === "player.vimeo.com") {
        m = u.pathname.match(/\/(\d+)/);
        if (m) embed = "https://player.vimeo.com/video/" + m[1];
      } else if (/(^|\.)ok\.ru$/.test(host)) {
        m = u.pathname.match(/\/video\/(\d+)/);
        if (m) embed = "https://ok.ru/videoembed/" + m[1];
      } else if (/(^|\.)(streamtape|abysswish|abyss|filemoon|dood|doodstream|voe|vidsrc|2embed|player)\.[a-z.]+$/.test(host) ||
        /^\/embed/.test(u.pathname) || /^\/e\//.test(u.pathname)) {
        embed = u.href;
      }
    }
    return embed
      ? { mode: "embed", src: embed, host: host, url: u.href }
      : { mode: "external", host: host, url: u.href };
  }

  function watchHost(url) {
    try {
      if (A.settings && A.settings.rewriteAvsUrl) url = A.settings.rewriteAvsUrl(url);
      return new URL(String(url)).hostname.replace(/^www\./i, "");
    } catch (_) { return "web"; }
  }

  function openPlayer(anime) {
    const info = watchInfo(anime.watchUrl);
    if (info.mode === "external") {
      window.open(info.url, "_blank", "noopener,noreferrer");
      A.ui.toast("Đã mở " + info.host + " ở tab ngoài.");
      return;
    }
    A.ui.modal({
      size: "wide",
      html:
        '<div class="msheet__head">' +
          '<div class="msheet__titles">' +
            '<h2 class="msheet__title">' + esc(anime.title) + "</h2>" +
            '<p class="msheet__sub">Đang phát trong app · ' + esc(info.host) + "</p>" +
          "</div>" +
          '<button type="button" class="icon-btn msheet__close" data-close aria-label="Đóng">' + icon("close") + "</button>" +
        "</div>" +
        '<div class="msheet__body msheet__body--player">' +
          '<div class="player">' +
            '<iframe src="' + esc(info.src) + '" title="' + esc(anime.title) + '" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="no-referrer"></iframe>' +
          "</div>" +
          '<p class="hint">Trình phát này chỉ dùng cho link cho phép nhúng. Nếu khung đen, mở tab ngoài bên dưới.</p>' +
        "</div>" +
        '<div class="msheet__foot">' +
          '<a class="btn btn--ghost" href="' + esc(info.url) + '" target="_blank" rel="noopener noreferrer">' + icon("external") + "Mở tab ngoài</a>" +
          '<span class="spacer"></span>' +
          '<button type="button" class="btn btn--primary" data-close>Đóng</button>' +
        "</div>",
    });
  }

  /* ---------------- dashboard (hero + stats + continue + recent) ---------------- */

  function heroSlide(anime, index, active) {
    const banner = A.media.url(anime.bannerKey);
    const progress = U.progressOf(anime);
    const meta = [];
    if (anime.releaseYear) meta.push(String(anime.releaseYear));
    const season = U.seasonLabel(anime.season);
    if (season) meta.push(season);
    if (anime.totalEpisodes) meta.push(anime.totalEpisodes + " tập");

    return (
      '<div class="hero__slide' + (banner ? "" : " hero__slide--plain") + (active ? " is-active" : "") + '" data-slide="' + index + '">' +
        (banner
          ? '<img class="hero__img" src="' + esc(banner) + '" alt="" draggable="false">'
          : '<div class="hero__gen" style="--h:' + U.hueOf(anime.title) + '" data-motif="' + U.motifOf(anime.title) + '"><div class="hero__gen-art"></div><div class="hero__grain"></div></div>') +
        '<div class="hero__scrim"></div>' +
        '<div class="hero__content">' +
          '<span class="hero__eyebrow">' + (anime.isFavorite ? "Tuyển chọn yêu thích" : "Trong archive của bạn") + "</span>" +
          '<h1 class="hero__title">' + esc(anime.title) + "</h1>" +
          (anime.altTitle ? '<p class="hero__alt">' + esc(anime.altTitle) + "</p>" : "") +
          '<div class="hero__meta">' +
            A.ui.badge(anime.status) +
            meta.map((m) => '<span class="htag">' + esc(m) + "</span>").join("") +
            (anime.rating != null ? '<span class="htag htag--star">' + icon("star") + " " + anime.rating.toFixed(1) + "</span>" : "") +
          "</div>" +
          (anime.synopsis ? '<p class="hero__synopsis">' + esc(anime.synopsis) + "</p>" : "") +
          (anime.totalEpisodes
            ? '<div class="hero__progress"><div class="hbar"><div class="hbar__fill" style="width:' +
              progress.percent.toFixed(1) + '%"></div></div><span>' + progress.label + " tập</span></div>"
            : "") +
          '<div class="hero__actions">' +
            '<button type="button" class="btn btn--primary" data-action="open" data-id="' + anime.id + '">' +
              icon("play") + (anime.status === "watching" ? "Xem tiếp" : "Mở hồ sơ") + "</button>" +
            '<button type="button" class="btn btn--ghost" data-action="edit" data-id="' + anime.id + '">' +
              icon("edit") + "Chỉnh sửa</button>" +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  /** Human label for a part: its tag (SS1) or the synced next SS number. */
  function partLabel(anime) {
    return U.partLabel(anime, A.state.seriesOf(anime));
  }

  function partStateLabel(status) {
    if (status === "completed") return "đã hoàn thành";
    if (status === "watching") return "đang xem";
    if (status === "plan") return "dự định xem";
    return "chưa rõ";
  }

  function partProgressList(anime, parts) {
    if (parts.length < 2) return "";
    const labels = U.partLabels(parts);
    const rows = parts.map((part) => {
      const current = part.id === anime.id;
      const total = Number(part.totalEpisodes) || 0;
      const watched = total
        ? Math.min(Number(part.currentEpisode) || 0, total) + "/" + total
        : String(Number(part.currentEpisode) || 0);
      const count = watched + " tập - " + partStateLabel(part.status);
      return (
        '<a class="part-progress__row' + (current ? " is-current" : "") + '" href="#/anime/' + part.id + '"' +
          (current ? ' aria-current="page"' : "") + ">" +
          '<span class="part-progress__name">' + esc(labels.get(part) || U.partLabel(part, parts)) + "</span>" +
          '<span class="part-progress__count">' + esc(count) + "</span>" +
        "</a>"
      );
    }).join("");
    return (
      '<div class="part-progress">' +
        '<div class="part-progress__head">Tiến độ các phần trong bộ</div>' +
        rows +
      "</div>"
    );
  }

  /** Per-kind episode tally — SS, Movie, OVA and Special never share a total. */
  function kindTally(stats) {
    const bits = U.PART_KINDS.map((kind) => {
      const bucket = stats.byKind && stats.byKind[kind];
      if (!bucket || (!bucket.total && !bucket.watched)) return "";
      return U.partKindLabel(kind) + " " + bucket.watched + (bucket.total ? "/" + bucket.total : " tập");
    }).filter(Boolean);
    return bits.length ? bits.join(" · ") : "Chưa ghi tập nào";
  }

  function dashboard() {
    const stats = A.state.stats();
    const featured = A.state.featured(4);
    const continueList = A.state.continueWatching(4);
    const recent = A.state.recentlyAdded(14);

    if (!A.state.items.length) {
      return {
        html:
          '<div class="apage">' +
            '<div class="welcome">' +
              '<p class="welcome__eyebrow">An Archive Collection</p>' +
              '<h1 class="welcome__title">Archive Of Người Tình Mùa Hạ</h1>' +
              '<p class="welcome__sub">Một không gian lưu trữ riêng cho những câu chuyện bạn không muốn quên. ' +
                "Bắt đầu bằng bộ anime đầu tiên — poster, banner, tiến độ và cảm nhận của riêng bạn.</p>" +
            "</div>" +
            A.ui.emptyState({
              title: "Archive đang trống",
              text: "Thêm bộ anime đầu tiên để bắt đầu xây dựng thư viện cá nhân của bạn.",
              actionHtml: '<button type="button" class="btn btn--primary" data-action="add">' + icon("plus") + "Thêm anime đầu tiên</button>",
            }) +
          "</div>",
        mount() {},
      };
    }

    const heroHtml = featured.length
      ? '<section class="hero" id="hero">' +
          featured.map((a, i) => heroSlide(a, i, i === 0)).join("") +
          (featured.length > 1
            ? '<div class="hero__dots" id="heroDots">' +
              featured.map((a, i) => '<button type="button" class="hero__dot' + (i === 0 ? " is-active" : "") +
                '" data-dot="' + i + '" aria-label="Banner ' + (i + 1) + '"></button>').join("") +
              "</div>"
            : "") +
        "</section>"
      : "";

    const statHtml =
      '<div class="stat-grid">' +
        '<div class="stat"><div class="stat__label">Trong archive</div>' +
          '<div class="stat__value">' + U.formatNumber(stats.total) + "<small>bộ</small></div>" +
          '<div class="stat__foot">' + stats.watching + " đang xem · " + stats.plan + " dự định</div></div>" +
        '<div class="stat"><div class="stat__label">Hoàn thành</div>' +
          '<div class="stat__value">' + U.formatNumber(stats.completed) + "<small>bộ</small></div>" +
          '<div class="stat__foot">' + (stats.total ? Math.round((stats.completed / stats.total) * 100) : 0) + "% thư viện</div></div>" +
        '<div class="stat"><div class="stat__label">Điểm trung bình</div>' +
          '<div class="stat__value">' + (stats.avgRating ? stats.avgRating.toFixed(1) : "—") + "<small>/10</small></div>" +
          '<div class="stat__foot">' + stats.rated + " bộ đã chấm điểm</div></div>" +
        '<div class="stat"><div class="stat__label">Tập đã xem</div>' +
          '<div class="stat__value">' + U.formatNumber(stats.episodesWatched) +
            "<small>/ " + (stats.episodesTotal || "?") + "</small></div>" +
          '<div class="stat__foot">' + kindTally(stats) + "</div></div>" +
      "</div>";

    const continueHtml = continueList.length
      ? '<section class="ablock">' +
          '<div class="section-head">' +
            '<h2 class="section-head__title">Xem tiếp</h2>' +
            '<span class="section-head__sub">' + continueList.length + " bộ đang dở</span>" +
            '<div class="section-head__actions">' +
              '<a class="btn btn--sm btn--ghost" href="#/watching">Xem tất cả' + icon("chevron") + "</a>" +
            "</div>" +
          "</div>" +
          '<div class="clist">' +
            continueList.map((a) => {
              const p = U.progressOf(a);
              return '<div class="crow" data-anime="' + a.id + '" role="button" tabindex="0">' +
                '<div class="crow__thumb">' + A.ui.posterBlock(a, true) + "</div>" +
                '<div class="crow__body">' +
                  '<div class="crow__title">' + esc(a.title) + "</div>" +
                  '<div class="crow__meta">' +
                    "<span>" + esc(p.label || "0 tập") + " tập</span>" +
                    (a.releaseYear ? "<span>· " + a.releaseYear + "</span>" : "") +
                    (a.rating != null ? '<span class="rating-chip">' + icon("star") + "<b>" + a.rating.toFixed(1) + "</b></span>" : "") +
                  "</div>" +
                  '<div class="hbar"><div class="hbar__fill" style="width:' + p.percent.toFixed(1) + '%"></div></div>' +
                "</div>" +
                '<div class="crow__actions" data-stop>' +
                  '<div class="stepper">' +
                    '<button type="button" data-action="progress-dec" data-id="' + a.id + '" aria-label="Giảm tập"' +
                      (a.currentEpisode <= 0 ? " disabled" : "") + ">" + icon("minus") + "</button>" +
                    "<span>" + a.currentEpisode + (a.totalEpisodes ? "/" + a.totalEpisodes : " tập") + "</span>" +
                    '<button type="button" data-action="progress-inc" data-id="' + a.id + '" aria-label="Tăng tập"' +
                      (a.totalEpisodes && a.currentEpisode >= a.totalEpisodes ? " disabled" : "") + ">" + icon("plus") + "</button>" +
                  "</div>" +
                "</div>" +
              "</div>";
            }).join("") +
          "</div>" +
        "</section>"
      : "";

    const recentHtml = recent.length
      ? '<section class="ablock">' +
          '<div class="section-head">' +
            '<h2 class="section-head__title">Mới thêm gần đây</h2>' +
            '<span class="section-head__sub">' + recent.length + " bộ</span>" +
            '<div class="section-head__actions">' +
              '<a class="btn btn--sm btn--ghost" href="#/collection">Toàn bộ thư viện' + icon("chevron") + "</a>" +
            "</div>" +
          "</div>" +
          '<div class="rail-wrap">' +
            '<button type="button" class="rail-nav rail-nav--prev" data-rail="prev" aria-label="Trước">' + icon("chevron") + "</button>" +
            '<div class="rail" id="recentRail">' + recent.map((a, i) => A.ui.card(a, i)).join("") + "</div>" +
            '<button type="button" class="rail-nav rail-nav--next" data-rail="next" aria-label="Sau">' + icon("chevron") + "</button>" +
          "</div>" +
        "</section>"
      : "";

    return {
      html: '<div class="apage apage--dash">' + heroHtml + statHtml + continueHtml + recentHtml + "</div>",
      mount(root) {
        const hero = root.querySelector("#hero");
        if (hero) {
          const slides = Array.from(hero.querySelectorAll(".hero__slide"));
          const dots = Array.from(hero.querySelectorAll("[data-dot]"));
          let index = 0;
          let hovered = false;

          const show = (next) => {
            index = (next + slides.length) % slides.length;
            slides.forEach((s, i) => {
              s.classList.toggle("is-active", i === index);
              s.inert = i !== index;
            });
            dots.forEach((d, i) => d.classList.toggle("is-active", i === index));
          };
          slides.forEach((s, i) => { s.inert = i !== 0; });

          const tick = () => { if (!hovered) show(index + 1); };
          const restart = () => {
            clearTimers();
            if (slides.length > 1) timers.push(setInterval(tick, 8500));
          };
          dots.forEach((dot) => {
            dot.addEventListener("click", () => {
              show(Number(dot.dataset.dot));
              restart();
            });
          });
          hero.addEventListener("mouseenter", () => { hovered = true; });
          hero.addEventListener("mouseleave", () => { hovered = false; });
          restart();
        }

        const rail = root.querySelector("#recentRail");
        if (rail) {
          root.querySelectorAll("[data-rail]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const delta = btn.dataset.rail === "next" ? 1 : -1;
              rail.scrollBy({ left: delta * (rail.clientWidth * 0.8), behavior: "smooth" });
            });
          });
        }
      },
    };
  }

  /* ---------------- library ---------------- */

  const LIBRARY_CONFIG = {
    collection: { title: "My Collection", sub: "Toàn bộ câu chuyện bạn đã lưu giữ, trong một khung hình.", fixed: null },
    watching: { title: "Watching", sub: "Những bộ đang dở — cập nhật tiến độ ngay trên thẻ.", fixed: "watching" },
    completed: { title: "Completed", sub: "Đã đi hết câu chuyện. Những bộ phim đã khép lại.", fixed: "completed" },
    plan: { title: "Plan to Watch", sub: "Danh sách chờ — cho một đêm mất ngủ nào đó.", fixed: "plan" },
    favorites: { title: "Favorites", sub: "Những bộ bạn sẽ giới thiệu cho người khác.", fixed: "favorites" },
  };

  function routeFilter(route) {
    const config = LIBRARY_CONFIG[route];
    if (!config) return null;
    return config.fixed || "all";
  }

  function toolbarHtml(count) {
    const ui = A.state.ui;
    const statusOptions = [
      ["all", "Tất cả"],
      ["watching", "Watching"],
      ["completed", "Completed"],
      ["plan", "Plan to Watch"],
      ["favorites", "Favorites"],
    ];
    const tally = A.state.stats();
    const counts = { all: tally.total, watching: tally.watching, completed: tally.completed, plan: tally.plan, favorites: tally.favorites };
    const genres = A.state.genreTally();

    return (
      '<div class="atoolbar">' +
        '<div class="chips" id="statusChips">' +
          statusOptions.map(([value, label]) =>
            '<button type="button" class="chip' + (ui.status === value ? " is-active" : "") + '" data-filter-status="' + value + '">' +
              esc(label) + "<em>" + counts[value] + "</em></button>"
          ).join("") +
        "</div>" +
        '<div class="atoolbar__spacer"></div>' +
        (genres.length
          ? '<select class="inp inp--bare" id="genreFilter" aria-label="Lọc theo thể loại">' +
            '<option value="all">Mọi thể loại</option>' +
            genres.map((g) => '<option value="' + esc(g.name) + '"' + (ui.genre === g.name ? " selected" : "") + ">" +
              esc(g.name) + " (" + g.count + ")</option>").join("") +
            "</select>"
          : "") +
        '<select class="inp inp--bare" id="sortSelect" aria-label="Sắp xếp">' +
          Object.keys(A.state.SORTS).map((key) =>
            '<option value="' + key + '"' + (ui.sort === key ? " selected" : "") + ">" +
              esc(A.state.SORTS[key].label) + "</option>").join("") +
        "</select>" +
        '<div class="viewtoggle" id="viewToggle">' +
          '<button type="button" data-view="grid" class="' + (ui.view === "grid" ? "is-on" : "") + '" aria-label="Dạng lưới" title="Lưới">' + icon("grid") + "</button>" +
          '<button type="button" data-view="list" class="' + (ui.view === "list" ? "is-on" : "") + '" aria-label="Dạng danh sách" title="Danh sách">' + icon("list") + "</button>" +
        "</div>" +
        '<span class="atoolbar__count">' + count + " bộ</span>" +
      "</div>"
    );
  }

  function listRow(anime) {
    const p = U.progressOf(anime);
    const meta = [];
    if (anime.releaseYear) meta.push(anime.releaseYear);
    if (anime.totalEpisodes) meta.push(anime.totalEpisodes + " tập");
    const genres = (anime.genres || []).slice(0, 3).join(" · ");
    return (
      '<div class="lrow" data-anime="' + anime.id + '" role="button" tabindex="0">' +
        '<div class="lrow__thumb">' + A.ui.posterBlock(anime, true) + "</div>" +
        '<div class="lrow__body">' +
          '<div class="lrow__title">' + esc(anime.title) +
            (anime.isFavorite ? '<span class="lrow__heart">' + icon("heart") + "</span>" : "") + "</div>" +
          '<div class="lrow__meta">' +
            "<span>" + esc(meta.join(" · ")) + "</span>" +
            (genres ? "<span>· " + esc(genres) + "</span>" : "") +
            (anime.rating != null ? '<span class="rating-chip">' + icon("star") + "<b>" + anime.rating.toFixed(1) + "</b></span>" : "") +
          "</div>" +
          (anime.totalEpisodes
            ? '<div class="hbar hbar--inline"><div class="hbar__fill" style="width:' + p.percent.toFixed(1) + '%"></div></div>'
            : "") +
        "</div>" +
        '<div class="lrow__actions" data-stop>' +
          A.ui.badge(anime.status) +
          '<div class="stepper">' +
            '<button type="button" data-action="progress-dec" data-id="' + anime.id + '" aria-label="Giảm tập"' +
              (anime.currentEpisode <= 0 ? " disabled" : "") + ">" + icon("minus") + "</button>" +
            "<span>" + anime.currentEpisode + (anime.totalEpisodes ? "/" + anime.totalEpisodes : " tập") + "</span>" +
            '<button type="button" data-action="progress-inc" data-id="' + anime.id + '" aria-label="Tăng tập"' +
              (anime.totalEpisodes && anime.currentEpisode >= anime.totalEpisodes ? " disabled" : "") + ">" + icon("plus") + "</button>" +
          "</div>" +
          '<button type="button" class="icon-btn" data-action="edit" data-id="' + anime.id + '" title="Sửa" aria-label="Sửa">' + icon("edit") + "</button>" +
        "</div>" +
      "</div>"
    );
  }

  /** Collapse a sorted row list into one entry per series, leading with its earliest part. */
  function collapseSeries(rows) {
    const order = [];
    const map = new Map();
    rows.forEach((anime) => {
      const key = U.normalizeText(anime.seriesTitle || anime.title || "");
      if (!map.has(key)) {
        map.set(key, { key, anime, count: 0, parts: [] });
        order.push(key);
      }
      const entry = map.get(key);
      entry.count += 1;
      entry.parts.push(anime);
      if ((anime.partNumber || 1) < (entry.anime.partNumber || 1)) entry.anime = anime;
    });
    return order.map((key) => {
      const entry = map.get(key);
      entry.parts = U.sortParts(entry.parts);
      entry.count = entry.parts.length;
      entry.anime = entry.parts[0];
      entry.seriesTitle = entry.anime.seriesTitle || entry.anime.title;
      return entry;
    });
  }

  function libraryPage(route) {
    const config = LIBRARY_CONFIG[route] || LIBRARY_CONFIG.collection;
    const ui = A.state.ui;
    const rows = A.state.query();
    const groups = collapseSeries(rows);
    const headings = [];
    if (ui.genre !== "all") headings.push("thể loại " + ui.genre);
    if (ui.search.trim()) headings.push("từ khoá “" + ui.search.trim() + "”");
    const filtered = Boolean(ui.search.trim() || headings.length);

    let body;
    if (!A.state.items.length) {
      body = A.ui.emptyState({
        title: "Chưa có gì trong archive",
        text: "Thêm bộ anime đầu tiên để bắt đầu xây dựng thư viện của bạn.",
        actionHtml: '<button type="button" class="btn btn--primary" data-action="add">' + icon("plus") + "Thêm anime</button>",
      });
    } else if (!rows.length) {
      body = A.ui.emptyState({
        title: "Không tìm thấy bộ nào",
        text: "Thử từ khoá khác, hoặc bỏ bộ lọc để xem toàn bộ thư viện.",
        actionHtml: '<button type="button" class="btn btn--ghost" data-action="reset-filters">' + icon("close") + "Bỏ bộ lọc</button>",
      });
    } else if (ui.view === "list") {
      body = '<div class="clist">' + rows.map(listRow).join("") + "</div>";
    } else {
      const cards = groups.map((group, i) =>
        A.ui.card(group.anime, i, {
          partCount: group.count,
          parts: group.parts,
          title: group.seriesTitle,
          seriesKey: group.count > 1 ? group.key : "",
        })
      ).join("");
      body = '<div class="agrid">' + cards + "</div>";
    }
    const shown = ui.view === "list" ? rows.length : groups.length;

    return {
      html:
        '<div class="apage">' +
          '<div class="apage__head">' +
            '<div><h1 class="apage__title">' + esc(config.title) + "</h1>" +
              '<p class="apage__sub">' + esc(config.sub) + "</p>" +
              (headings.length ? '<p class="apage__sub apage__sub--accent">Đang lọc theo ' + esc(headings.join(", ")) + "</p>" : "") +
            "</div>" +
            '<div class="apage__stats">' +
              '<div class="pstat"><b>' + shown + "</b><span>" +
                (filtered ? "kết quả" : "bộ") + "</span></div>" +
              '<div class="pstat"><b>' + U.formatNumber(A.state.stats().favorites) + "</b><span>yêu thích</span></div>" +
            "</div>" +
          "</div>" +
          toolbarHtml(shown) +
          body +
        "</div>",
      mount(root) {
        const statusChips = root.querySelector("#statusChips");
        if (statusChips) {
          statusChips.addEventListener("click", (event) => {
            const btn = event.target.closest("[data-filter-status]");
            if (!btn) return;
            setUi({ status: btn.dataset.filterStatus });
          });
        }
        const genre = root.querySelector("#genreFilter");
        if (genre) genre.addEventListener("change", () => setUi({ genre: genre.value }));
        const sort = root.querySelector("#sortSelect");
        if (sort) sort.addEventListener("change", () => setUi({ sort: sort.value }));
        const toggle = root.querySelector("#viewToggle");
        if (toggle) {
          toggle.addEventListener("click", (event) => {
            const btn = event.target.closest("[data-view]");
            if (btn) setUi({ view: btn.dataset.view });
          });
        }
        const reset = root.querySelector('[data-action="reset-filters"]');
        if (reset) reset.addEventListener("click", () => setUi({ status: "all", genre: "all", search: "" }));
      },
    };
  }

  /* ---------------- detail + album ---------------- */

  function albumRow(part, active) {
    const progress = U.progressOf(part);
    const season = U.seasonLabel(part.season);
    const label = partLabel(part);
    const tagText = (part.extraTags || [])
      .filter((tag) => String(tag || "").trim().toUpperCase() !== label.toUpperCase())
      .join(" · ");
    const meta = [season, tagText, part.releaseYear ? String(part.releaseYear) : ""].filter(Boolean).join(" · ");
    return (
      '<a class="album-row' + (active ? " is-active" : "") + '" href="#/anime/' + part.id + '"' +
        (active ? ' aria-current="page"' : "") + ">" +
        '<span class="album-row__poster">' + A.ui.coverArt(part, true) + "</span>" +
        '<span class="album-row__body">' +
          '<span class="album-row__top">' +
            '<span class="album-row__part">' + esc(label) + "</span>" +
            (U.partKindOf(part) !== "ss"
              ? '<span class="album-row__kind">' + esc(U.partKindLabel(U.partKindOf(part))) + "</span>"
              : "") +
            (meta ? '<span class="album-row__season">' + esc(meta) + "</span>" : "") +
            '<span class="album-row__state">' + esc(U.statusLabel(part.status)) + "</span>" +
          "</span>" +
          '<span class="album-row__title">' + esc(part.title) + "</span>" +
          (part.altTitle ? '<span class="album-row__alt">' + esc(part.altTitle) + "</span>" : "") +
          '<span class="album-row__bar"><i style="width:' + progress.percent.toFixed(1) + '%"></i></span>' +
        "</span>" +
        '<span class="album-row__side">' +
          '<span class="album-row__eps">' + (part.totalEpisodes ? part.currentEpisode + "/" + part.totalEpisodes : part.currentEpisode + " tập") + "</span>" +
          (part.rating != null ? '<span class="album-row__score">' + icon("star") + part.rating.toFixed(1) + "</span>" : "") +
        "</span>" +
        '<span class="album-row__chev">' + icon("chevron") + "</span>" +
      "</a>"
    );
  }

  function seriesSection(anime) {
    const all = A.state.seriesOf(anime);
    if (all.length < 2) return "";
    return (
      '<section class="asection">' +
        '<div class="asection__head">' +
          '<h2 class="asection__title">Cùng bộ · ' + all.length + " phần</h2>" +
          '<a class="btn btn--sm btn--ghost" href="#/series/' + encodeURIComponent(A.state.seriesKey(anime)) + '">' +
            "Mở album" + icon("chevron") + "</a>" +
        "</div>" +
        '<div class="album-list">' + all.map((part) => albumRow(part, part.id === anime.id)).join("") + "</div>" +
      "</section>"
    );
  }

  function seriesPage(rawKey) {
    let key = String(rawKey || "");
    try { key = decodeURIComponent(key); } catch (_) { /* keep raw */ }
    const parts = A.state.seriesByKey(key);

    if (!parts.length) {
      return {
        html: '<div class="apage">' + A.ui.emptyState({
          title: "Không tìm thấy album",
          text: "Bộ này có thể đã bị xoá, hoặc các phần của nó đã đổi tên.",
          actionHtml: '<a class="btn btn--primary" href="#/collection">' + icon("arrowLeft") + "Về thư viện</a>",
        }) + "</div>",
        mount() {},
      };
    }

    const seriesTitle = parts[0].seriesTitle || parts[0].title;
    const totalEpisodes = parts.reduce((n, p) => n + (Number(p.totalEpisodes) || 0), 0);
    const watched = parts.reduce((n, p) => n + (Number(p.currentEpisode) || 0), 0);
    const allHaveTotal = parts.every((p) => (Number(p.totalEpisodes) || 0) > 0);
    const percent = totalEpisodes ? Math.min(100, (watched / totalEpisodes) * 100) : 0;
    const rated = parts.filter((p) => typeof p.rating === "number");
    const avg = rated.length ? rated.reduce((n, p) => n + p.rating, 0) / rated.length : null;
    const done = parts.filter((p) => p.status === "completed").length;
    const years = parts.map((p) => p.releaseYear).filter(Boolean);
    const yearText = years.length
      ? (Math.min.apply(null, years) === Math.max.apply(null, years)
        ? String(years[0])
        : Math.min.apply(null, years) + " – " + Math.max.apply(null, years))
      : "";

    const chips = [
      '<span class="htag htag--part">' + parts.length + " phần</span>",
    ].concat(U.PART_KINDS.map((kind) => {
      const rows = parts.filter((p) => U.partKindOf(p) === kind);
      if (!rows.length) return "";
      const total = rows.reduce((n, p) => n + (Number(p.totalEpisodes) || 0), 0);
      const seen = rows.reduce((n, p) => n + (Number(p.currentEpisode) || 0), 0);
      return '<span class="htag">' + esc(U.partKindLabel(kind)) + " " + seen + (total ? "/" + total : " tập") + "</span>";
    })).concat([
      yearText ? '<span class="htag">' + esc(yearText) + "</span>" : "",
      '<span class="htag">' + done + "/" + parts.length + " hoàn thành</span>",
      avg != null ? '<span class="htag htag--star">' + icon("star") + " " + avg.toFixed(1) + "/10</span>" : "",
    ]).filter(Boolean).join("");

    return {
      html:
        '<div class="apage"><div class="album">' +
          '<a class="btn btn--ghost btn--sm" href="#/collection">' + icon("arrowLeft") + "Thư viện</a>" +
          '<header class="album__hero">' +
            '<p class="album__eyebrow">' + icon("layers") + "Album · " + parts.length + " phần</p>" +
            '<h1 class="album__title">' + esc(seriesTitle) + "</h1>" +
            '<div class="album__meta">' + chips + "</div>" +
            '<div class="album__progress">' +
              '<div class="hbar hbar--tall"><div class="hbar__fill" style="width:' + percent.toFixed(1) + '%"></div></div>' +
              "<span>" + (allHaveTotal ? watched + " / " + totalEpisodes + " tập" : watched + " tập đã xem") + "</span>" +
            "</div>" +
            '<div class="album__actions">' +
              '<a class="btn btn--primary" href="#/anime/' + parts[0].id + '">' + icon("film") + "Mở phần đầu</a>" +
              '<button type="button" class="btn btn--ghost" data-action="add-part" data-series="' + esc(key) +
                '" data-series-name="' + esc(seriesTitle) + '">' + icon("plus") + "Thêm phần mới</button>" +
            "</div>" +
          "</header>" +
          '<div class="album__list-head">' +
            "<h2>Các phần</h2>" +
            "<span>" + parts.length + " mục</span>" +
          "</div>" +
          '<div class="album-list">' + parts.map((part) => albumRow(part, false)).join("") + "</div>" +
        "</div></div>",
      mount() {},
    };
  }

  function detail(id) {
    const anime = A.state.byId(id);
    if (!anime) {
      return {
        html: '<div class="apage">' + A.ui.emptyState({
          title: "Không tìm thấy anime",
          text: "Bộ anime này có thể đã bị xoá khỏi archive.",
          actionHtml: '<a class="btn btn--primary" href="#/collection">' + icon("arrowLeft") + "Về thư viện</a>",
        }) + "</div>",
        mount() {},
      };
    }

    const banner = A.media.url(anime.bannerKey);
    const poster = A.media.url(anime.posterKey);
    const progress = U.progressOf(anime);
    const info = anime.watchUrl ? watchInfo(anime.watchUrl) : null;
    const partTag = partLabel(anime);
    const extraTags = (anime.extraTags || [])
      .filter((tag) => String(tag || "").trim().toUpperCase() !== partTag.toUpperCase());
    const facts = [
      ["Bộ / Album", anime.seriesTitle && anime.seriesTitle !== anime.title ? anime.seriesTitle : "—"],
      ["Phần", partTag],
      ["Mùa phát sóng", U.seasonLabel(anime.season) || "—"],
      ["Nhãn bổ sung", extraTags.join(" · ") || "—"],
      ["Năm phát hành", anime.releaseYear ? String(anime.releaseYear) : "—"],
      ["Số tập", anime.totalEpisodes ? anime.totalEpisodes + " tập" : "—"],
      ["Đang xem", anime.currentEpisode + " tập"],
      ["Trạng thái", U.statusLabel(anime.status)],
      ["Link xem", anime.watchUrl ? watchHost(anime.watchUrl) + (info.mode === "embed" ? " · phát trong app" : " · mở tab ngoài") : "—"],
      ["Thêm vào archive", U.formatDate(anime.createdAt)],
      ["Cập nhật lần cuối", U.formatDate(anime.updatedAt)],
    ];

    let watchBtn = "";
    if (anime.watchUrl) {
      watchBtn = info.mode === "embed"
        ? '<button type="button" class="btn btn--primary" data-action="play" data-id="' + anime.id + '">' + icon("play") + "Phát trong app · " + esc(info.host) + "</button>"
        : '<a class="btn btn--primary" href="' + esc(info.url) + '" target="_blank" rel="noopener noreferrer" data-stop>' + icon("external") + "Mở ngoài · " + esc(info.host) + "</a>";
    }

    return {
      html:
        '<div class="apage"><div class="detail">' +
          '<a class="btn btn--ghost btn--sm detail__back" href="#/collection">' + icon("arrowLeft") + "Thư viện</a>" +
          '<div class="detail__banner' + (banner ? "" : " detail__banner--plain") + '"' + (banner ? "" : ' style="--h:' + U.hueOf(anime.title) + '" data-motif="' + U.motifOf(anime.title) + '"') + ">" +
            (banner ? '<img src="' + esc(banner) + '" alt="">' : '<div class="gen__art"></div><div class="gen__grain"></div>') +
          "</div>" +
          '<div class="detail__grid">' +
            "<div>" +
              '<div class="detail__poster">' +
                (poster ? '<img src="' + esc(poster) + '" alt="Poster ' + esc(anime.title) + '">' : A.ui.posterBlock(anime, false)) +
              "</div>" +
              '<div class="detail__poster-actions">' +
                '<button type="button" class="btn btn--ghost btn--sm" data-action="edit" data-id="' + anime.id + '">' + icon("edit") + "Sửa</button>" +
                '<button type="button" class="btn btn--sm ' + (anime.isFavorite ? "btn--soft" : "btn--ghost") +
                  '" data-action="fav" data-id="' + anime.id + '">' + icon("heart") + (anime.isFavorite ? "Đã thích" : "Yêu thích") + "</button>" +
              "</div>" +
            "</div>" +
            '<div class="detail__head">' +
              '<h1 class="detail__title">' + esc(anime.title) + "</h1>" +
              (anime.altTitle ? '<p class="detail__alt">' + esc(anime.altTitle) + "</p>" : "") +
              '<div class="detail__meta">' +
                A.ui.badge(anime.status) +
                (partTag ? '<span class="htag htag--part">' + esc(partTag) + "</span>" : "") +
                (anime.releaseYear ? '<span class="htag">' + anime.releaseYear + "</span>" : "") +
                (anime.season ? '<span class="htag">' + esc(U.seasonLabel(anime.season)) + "</span>" : "") +
                extraTags.map((tag) => '<span class="htag htag--alt">' + esc(tag) + "</span>").join("") +
                (anime.totalEpisodes ? '<span class="htag">' + anime.totalEpisodes + " tập</span>" : "") +
                (anime.rating != null ? '<span class="htag htag--star">' + icon("star") + " " + anime.rating.toFixed(1) + "/10</span>" : "") +
                (anime.genres || []).map((g) => '<span class="htag">' + esc(g) + "</span>").join("") +
              "</div>" +
              '<div class="detail__actions">' +
                watchBtn +
                '<button type="button" class="btn ' + (anime.watchUrl ? "btn--ghost" : "btn--primary") + '" data-action="progress-inc" data-id="' + anime.id + '"' +
                  (anime.totalEpisodes && anime.currentEpisode >= anime.totalEpisodes ? " disabled" : "") + ">" +
                  icon("plus") + "Xem thêm một tập</button>" +
                (anime.status !== "completed"
                  ? '<button type="button" class="btn btn--soft" data-action="complete" data-id="' + anime.id + '">' + icon("check") + "Đánh dấu hoàn thành</button>"
                  : '<button type="button" class="btn btn--ghost" data-action="reopen" data-id="' + anime.id + '">' + icon("clock") + "Xem lại từ đầu</button>") +
                '<button type="button" class="btn btn--danger btn--icon" data-action="delete" data-id="' + anime.id + '" title="Xoá anime" aria-label="Xoá anime">' + icon("trash") + "</button>" +
              "</div>" +
              (info && info.mode === "external"
                ? '<p class="detail__watch-note">' + icon("info") + "Trang này chặn nhúng iframe (X-Frame-Options) — nút xem sẽ mở tab ngoài.</p>"
                : info && info.mode === "embed"
                  ? '<p class="detail__watch-note">' + icon("play") + "Link cho phép nhúng — phát ngay trong cửa sổ player.</p>"
                  : "") +
            "</div>" +
          "</div>" +

          '<div class="detail__body">' +
            "<div>" +
              '<section class="asection">' +
                '<h2 class="asection__title">Tóm tắt</h2>' +
                (anime.synopsis
                  ? '<p class="detail__text">' + esc(anime.synopsis) + "</p>"
                  : '<p class="detail__text detail__text--muted">Chưa có tóm tắt cho bộ này.</p>') +
              "</section>" +
              '<section class="asection">' +
                '<h2 class="asection__title">Ghi chú cá nhân</h2>' +
                (anime.notes
                  ? '<div class="notes-card">' + esc(anime.notes) + "</div>"
                  : '<p class="detail__text detail__text--muted">Chưa có ghi chú. Nhấn “Sửa” để viết lại cảm nhận của bạn.</p>') +
              "</section>" +
            "</div>" +
            "<div>" +
              '<section class="asection">' +
                '<h2 class="asection__title">Tiến độ · ' + esc(partLabel(anime)) + "</h2>" +
                '<div class="panel progress-panel">' +
                  '<div class="progress-panel__top">' +
                    '<div class="progress-panel__num">' + anime.currentEpisode +
                      (anime.totalEpisodes ? "<small>/ " + anime.totalEpisodes + " tập</small>" : "<small>tập</small>") + "</div>" +
                    (anime.rating != null
                      ? '<div class="rating-display"><span class="rating-display__num">' + anime.rating.toFixed(1) + "<small>/10</small></span></div>"
                      : '<span class="htag">Chưa chấm điểm</span>') +
                  "</div>" +
                  '<div class="hbar hbar--tall"><div class="hbar__fill" style="width:' + progress.percent.toFixed(1) + '%"></div></div>' +
                  '<div class="progress-panel__controls">' +
                    '<div class="stepper">' +
                      '<button type="button" data-action="progress-dec" data-id="' + anime.id + '" aria-label="Giảm tập"' +
                        (anime.currentEpisode <= 0 ? " disabled" : "") + ">" + icon("minus") + "</button>" +
                      "<span>" + anime.currentEpisode + (anime.totalEpisodes ? " / " + anime.totalEpisodes : " tập") + "</span>" +
                      '<button type="button" data-action="progress-inc" data-id="' + anime.id + '" aria-label="Tăng tập"' +
                        (anime.totalEpisodes && anime.currentEpisode >= anime.totalEpisodes ? " disabled" : "") + ">" + icon("plus") + "</button>" +
                    "</div>" +
                    '<input class="inp inp--num" type="number" min="0" max="' + (anime.totalEpisodes || 5000) + '" value="' + anime.currentEpisode +
                      '" id="progressInput" aria-label="Tập hiện tại" />' +
                    '<button type="button" class="btn btn--sm btn--ghost" data-action="progress-set" data-id="' + anime.id + '">Đặt</button>' +
                  "</div>" +
                  '<div class="progress-panel__total">' +
                    '<label class="progress-panel__total-label" for="totalInput">Tổng tập</label>' +
                    '<input class="inp inp--num" id="totalInput" type="number" min="0" max="5000" step="1" inputmode="numeric" placeholder="12" value="' + (anime.totalEpisodes ? anime.totalEpisodes : "") + '" aria-label="Tổng tập" />' +
                    '<button type="button" class="btn btn--sm btn--ghost" data-action="total-set" data-id="' + anime.id + '">Lưu tổng</button>' +
                  "</div>" +
                  (anime.totalEpisodes && anime.currentEpisode >= anime.totalEpisodes && anime.status !== "completed"
                    ? '<button type="button" class="btn btn--soft btn--sm progress-panel__done" data-action="complete" data-id="' + anime.id + '">' +
                        icon("check") + "Đã xem hết — đánh dấu hoàn thành</button>"
                    : "") +
                "</div>" +
                partProgressList(anime, A.state.seriesOf(anime)) +
              "</section>" +
              '<section class="asection">' +
                '<h2 class="asection__title">Thông tin</h2>' +
                '<div class="panel"><div class="detail__facts">' +
                  facts.map(([k, v]) => '<div class="detail__fact"><span>' + esc(k) + "</span><b>" + esc(v) + "</b></div>").join("") +
                "</div></div>" +
              "</section>" +
              seriesSection(anime) +
            "</div>" +
          "</div>" +
        "</div></div>",
      mount(root) {
        const input = root.querySelector("#progressInput");
        if (input) {
          input.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              setProgress(anime.id, input.value);
            }
          });
        }
        const totalInput = root.querySelector("#totalInput");
        if (totalInput) {
          totalInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              setTotal(anime.id, totalInput.value);
            }
          });
        }
      },
    };
  }

  /* ---------------- shell: sidebar + content + titlebar ---------------- */

  function titlebarHtml() {
    return (
      '<div class="segmented" id="titleStatus" role="tablist">' +
        '<button class="seg" data-status="all" role="tab">Tất cả</button>' +
        '<button class="seg" data-status="watching" role="tab">Đang xem</button>' +
        '<button class="seg" data-status="plan" role="tab">Dự định</button>' +
        '<button class="seg" data-status="completed" role="tab">Hoàn thành</button>' +
        '<button class="seg" data-status="favorites" role="tab">Yêu thích</button>' +
      "</div>" +
      '<label class="search">' +
        icon("search") +
        '<input id="globalSearch" type="search" placeholder="Tìm trong thư viện" spellcheck="false" autocomplete="off" />' +
        '<kbd id="searchHint">⌘K</kbd>' +
      "</label>" +
      '<button class="tool-btn tool-btn--accent" id="addBtn" title="Thêm bộ mới" aria-label="Thêm bộ mới">' + icon("plus") + "</button>"
    );
  }

  function sidebarHtml() {
    const s = A.settings.get();
    const avatar = A.settings.avatarUrl();
    const initial = String(s.profile.name || "Q").trim().charAt(0).toUpperCase() || "Q";
    const item = (nav, label, ic, count) =>
      '<button class="side-item" data-nav="' + nav + '">' + ic + "<span>" + label + "</span>" +
      (count === "" ? "" : '<b class="side-count" data-count="' + nav + '">' + (count || 0) + "</b>") +
      "</button>";
    return (
      '<nav class="side-group">' +
        '<p class="side-label">Thư viện</p>' +
        item("dashboard", "Khám phá", icon("home"), "") +
        item("all", "Tất cả", icon("grid")) +
        item("watching", "Đang xem", icon("play")) +
        item("plan", "Dự định", icon("calendar")) +
        item("completed", "Hoàn thành", icon("check")) +
        item("favorites", "Yêu thích", icon("heart")) +
      "</nav>" +
      '<nav class="side-group">' +
        '<p class="side-label">Bộ sưu tập</p>' +
        item("parts", "Bộ nhiều phần", icon("layers")) +
      "</nav>" +
      '<div class="side-foot">' +
        '<div class="side-brand">' +
          '<b id="brandName">' + esc(s.brand.name) + "</b>" +
          '<i id="brandTagline">' + esc(s.brand.tagline) + "</i>" +
          '<em><span id="sealLabel">' + esc(s.brand.sealLabel) + '</span> · <span id="sealName">' + esc(s.brand.sealName) + "</span></em>" +
        "</div>" +
        '<button class="side-user" id="sideUser" title="Mở Bio">' +
          '<span class="avatar">' + (avatar ? '<img src="' + esc(avatar) + '" alt="">' : esc(initial)) + "</span>" +
          '<span class="side-user__meta"><b>' + esc(s.profile.name || "Chưa đặt tên") + "</b><i>Lưu trên máy này</i></span>" +
        "</button>" +
      "</div>"
    );
  }

  function updateCounts() {
    if (!host) return;
    const stats = A.state.stats();
    const multi = A.state.items.filter((a) => A.state.seriesOf(a).length > 1).length;
    const map = { all: stats.total, watching: stats.watching, completed: stats.completed, plan: stats.plan, favorites: stats.favorites, parts: multi };
    Object.keys(map).forEach((key) => {
      const node = host.querySelector('[data-count="' + key + '"]');
      if (node) node.textContent = String(map[key]);
    });
  }

  function navKey(route) {
    if (route === "anime" || route === "series") return "all";
    if (route === "dashboard") return "dashboard";
    return route;
  }

  function syncNav() {
    if (!host) return;
    const key = navKey(current.route);
    host.querySelectorAll(".side-item[data-nav]").forEach((item) => {
      item.classList.toggle("is-on", item.dataset.nav === key);
    });
    const uiStatus = A.state.ui.status;
    const tools = document.getElementById("tbTools");
    if (tools) {
      tools.querySelectorAll(".seg").forEach((seg) => {
        const active = current.route === "dashboard" ? "all" : uiStatus;
        seg.classList.toggle("is-on", seg.dataset.status === active);
      });
      const search = tools.querySelector("#globalSearch");
      if (search && search.value !== A.state.ui.search) search.value = A.state.ui.search;
    }
  }

  function ensureShell() {
    if (host.querySelector(".anime-app") || host.querySelector(".acontent--classic")) return;
    if (!chrome) {
      /* Classic shell owns navigation; the app only fills the view surface. */
      host.innerHTML = '<section class="acontent acontent--classic" id="animeScroll"></section>';
      scrollEl = host.querySelector("#animeScroll");
      return;
    }
    host.innerHTML =
      '<div class="anime-app">' +
        '<aside class="asider" id="animeSide">' + sidebarHtml() + "</aside>" +
        '<section class="acontent" id="animeScroll"></section>' +
      "</div>";
    scrollEl = host.querySelector("#animeScroll");
    host.querySelector("#animeSide").addEventListener("click", (event) => {
      const btn = event.target.closest(".side-item[data-nav]");
      if (btn) {
        const nav = btn.dataset.nav;
        if (nav === "dashboard") navigate("dashboard");
        else if (nav === "parts") {
          A.state.ui.status = "all";
          A.state.ui.search = "";
          navigate("collection");
        } else {
          A.state.ui.status = nav === "all" ? "all" : nav;
          A.state.ui.search = "";
          navigate("collection");
        }
        return;
      }
      if (event.target.closest("#sideUser")) {
        if (A.shell) A.shell.openApp("bio");
      }
    });
  }

  function updateSideFoot() {
    if (!host) return;
    const side = host.querySelector("#animeSide");
    if (!side) return;
    /* sidebarHtml() is a fragment of several groups, not a single node — the
       whole fragment replaces the aside, then nav state is re-applied. */
    side.innerHTML = sidebarHtml();
    if (mounted) {
      syncNav();
      updateCounts();
    }
  }

  function maxScroll() { return scrollEl ? Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight) : 0; }

  function setScroll(top) {
    if (!scrollEl) return;
    const prev = scrollEl.style.scrollBehavior;
    scrollEl.style.scrollBehavior = "auto";
    scrollEl.scrollTop = top;
    scrollEl.style.scrollBehavior = prev;
  }

  function pageTitle(route) {
    return {
      dashboard: "Khám phá", collection: "My Collection", watching: "Watching",
      completed: "Completed", plan: "Plan to Watch", favorites: "Favorites",
      anime: "Hồ sơ anime", series: "Album",
    }[route] || "AnimeVietSub";
  }

  function render(keepScroll) {
    if (!mounted || !host) return;
    ensureShell();
    const next = parseHash();
    const changed = next.route !== current.route || next.arg !== current.arg;
    const previousRoute = current.route;
    const previousScroll = scrollEl.scrollTop;
    current = next;
    clearTimers();

    if (previousRoute !== next.route && typeof routeFilter === "function") {
      const preset = routeFilter(next.route);
      if (preset) A.state.ui.status = preset;
    }

    let page;
    try {
      page = ROUTES[current.route](current.arg);
    } catch (err) {
      console.error(err);
      page = {
        html: '<div class="apage">' + A.ui.emptyState({ title: "Có lỗi khi mở trang", text: err.message || "Không rõ nguyên nhân." }) + "</div>",
        mount() {},
      };
    }

    scrollEl.innerHTML = page.html;
    if (typeof page.mount === "function") {
      try { page.mount(scrollEl); } catch (err) { console.error(err); }
    }
    syncNav();
    updateCounts();

    if (changed || keepScroll === false) setScroll(0);
    else setScroll(Math.min(previousScroll, maxScroll()));

    if (A.shell) A.shell.setTitle(pageTitle(current.route));
  }

  function setUi(patch) {
    Object.assign(A.state.ui, patch);
    render(true);
  }

  function refresh(reset) {
    render(!reset);
  }

  function openEditor(anime, prefill) {
    if (!mounted) return;
    A.editor.open(anime || null, {
      prefill: prefill || null,
      onSaved: (kind, record) => {
        refresh();
        if (kind === "create" && record) {
          setTimeout(() => {
            if (A.shell) A.shell.openApp("anime");
            navigate("anime/" + record.id);
          }, 120);
        }
      },
      onDelete: () => {
        if (current.route === "anime") navigate("collection");
        else refresh();
      },
    });
  }

  async function removeAnime(anime) {
    const ok = await A.ui.confirm({
      title: "Xoá khỏi archive?",
      messageHtml: 'Toàn bộ thông tin và hình ảnh của <span class="confirm__name">' + esc(anime.title) +
        "</span> sẽ bị xoá khỏi thiết bị này.",
      confirmLabel: "Xoá vĩnh viễn",
      danger: true,
    });
    if (!ok) return;
    await A.state.remove(anime.id);
    A.ui.toast("Đã xoá khỏi archive.", "good");
    if (current.route === "anime" && Number(current.arg) === anime.id) navigate("collection");
    else refresh();
  }

  async function setProgress(id, value) {
    const anime = A.state.byId(id);
    if (!anime) return;
    const requested = parseInt(value, 10) || 0;
    const total = Number(anime.totalEpisodes) || 0;
    const record = await A.state.setProgress(id, requested);
    if (!record) return;
    if (total > 0 && requested > total) {
      A.ui.toast("Tối đa " + total + " tập cho phần này.", "bad");
    }
    refresh();
  }

  async function setTotal(id, value) {
    const record = await A.state.setTotal(id, value);
    if (!record) return;
    A.ui.toast(record.totalEpisodes ? "Đã đặt tổng " + record.totalEpisodes + " tập." : "Đã bỏ giới hạn tổng tập.", "good");
    refresh();
  }

  /* ---------------- global events (bound once) ---------------- */

  function handleAction(event) {
    const actionEl = event.target.closest("[data-action]");
    if (!actionEl || !host.contains(actionEl)) return false;
    const action = actionEl.dataset.action;
    const id = Number(actionEl.dataset.id);
    const anime = id ? A.state.byId(id) : null;

    switch (action) {
      case "add":
        event.preventDefault();
        openEditor(null);
        return true;
      case "edit":
        event.preventDefault();
        if (anime) openEditor(anime);
        return true;
      case "delete":
        event.preventDefault();
        if (anime) removeAnime(anime);
        return true;
      case "fav":
        event.preventDefault();
        event.stopPropagation();
        if (anime) {
          A.state.toggleFavorite(anime.id).then((record) => {
            A.ui.toast(record.isFavorite ? "Đã thêm vào yêu thích." : "Đã bỏ khỏi yêu thích.", "good");
            refresh();
          });
        }
        return true;
      case "open":
        event.preventDefault();
        if (id) navigate("anime/" + id);
        return true;
      case "play":
        event.preventDefault();
        if (anime) openPlayer(anime);
        return true;
      case "add-part":
        event.preventDefault();
        openEditor(null, { seriesTitle: actionEl.dataset.seriesName || "" });
        return true;
      case "progress-inc":
      case "progress-dec":
        event.preventDefault();
        event.stopPropagation();
        if (anime) {
          const delta = action === "progress-inc" ? 1 : -1;
          setProgress(anime.id, (Number(anime.currentEpisode) || 0) + delta);
        }
        return true;
      case "progress-set": {
        event.preventDefault();
        const input = document.getElementById("progressInput");
        if (anime && input) setProgress(anime.id, input.value);
        return true;
      }
      case "total-set": {
        event.preventDefault();
        const totalInput = document.getElementById("totalInput");
        if (anime && totalInput) setTotal(anime.id, totalInput.value);
        return true;
      }
      case "complete":
        event.preventDefault();
        if (anime) {
          A.state.setStatus(anime.id, "completed").then(() => {
            A.ui.toast("Đã đánh dấu hoàn thành.", "good");
            refresh();
          });
        }
        return true;
      case "reopen":
        event.preventDefault();
        if (anime) {
          A.state.setProgress(anime.id, 0).then(() => {
            A.ui.toast("Đã đưa về trạng thái đang xem.", "good");
            refresh();
          });
        }
        return true;
      case "reset-filters":
        event.preventDefault();
        setUi({ status: "all", genre: "all", search: "" });
        return true;
      default:
        return false;
    }
  }

  document.addEventListener("click", (event) => {
    if (!mounted || !host || !host.contains(event.target)) return;
    if (handleAction(event)) return;
    const card = event.target.closest("[data-anime]");
    if (card && !event.target.closest("[data-stop]")) {
      if (card.dataset.series) navigate("series/" + encodeURIComponent(card.dataset.series));
      else navigate("anime/" + card.dataset.anime);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!mounted || !host || !host.contains(event.target)) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    const card = event.target.closest("[data-anime]");
    if (card && event.target === card) {
      event.preventDefault();
      if (card.dataset.series) navigate("series/" + encodeURIComponent(card.dataset.series));
      else navigate("anime/" + card.dataset.anime);
    }
  });

  /* ---------------- titlebar wiring ---------------- */

  function wireTitlebar(tools) {
    const seg = tools.querySelector("#titleStatus");
    if (seg) {
      seg.addEventListener("click", (event) => {
        const btn = event.target.closest(".seg");
        if (!btn) return;
        if (current.route === "dashboard" || current.route === "collection" || ROUTES[current.route]) {
          if (!LIBRARY_CONFIG[current.route]) {
            navigate("collection");
          }
        }
        A.state.ui.status = btn.dataset.status;
        if (current.route === "dashboard") navigate("collection");
        else render(true);
      });
    }
    const search = tools.querySelector("#globalSearch");
    if (search) {
      const onSearch = U.debounce(() => {
        const value = search.value;
        A.state.ui.search = value;
        if (value.trim() && ["dashboard", "settings", "collection"].indexOf(current.route) !== -1) {
          if (current.route === "collection") { render(false); return; }
          A.state.ui.status = "all";
          navigate("collection");
          return;
        }
        if (current.route === "collection" || LIBRARY_CONFIG[current.route] || current.route === "dashboard") render(false);
      }, 170);
      search.addEventListener("input", onSearch);
      search.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          search.value = "";
          A.state.ui.search = "";
          render(false);
          search.blur();
        }
      });
    }
    const addBtn = tools.querySelector("#addBtn");
    if (addBtn) addBtn.addEventListener("click", () => openEditor(null));
    const hint = tools.querySelector("#searchHint");
    if (hint) {
      const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
      hint.textContent = isMac ? "⌘K" : "Ctrl K";
    }
    syncNav();
  }

  function mount(hostEl, options) {
    host = hostEl;
    chrome = !(options && options.chrome === false);
    mounted = true;
    current = parseHash();
    render(true);
  }

  function unmount() {
    mounted = false;
    clearTimers();
  }

  function focusSearch() {
    if (!mounted) return;
    const input = document.getElementById("globalSearch");
    if (input) { input.focus(); input.select(); }
  }

  A.animeApp = {
    titlebarHtml,
    wireTitlebar,
    mount,
    unmount,
    render,
    refresh,
    setUi,
    openEditor,
    navigate,
    focusSearch,
    current: () => current,
    updateSideFoot,
  };
})(window.Archive = window.Archive || {});
