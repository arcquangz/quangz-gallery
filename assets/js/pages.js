/* Archive — pages */
(function (A) {
  "use strict";

  const U = A.util;
  const esc = U.esc;
  const icon = A.ui.icon;
  const timers = [];

  function clearTimers() {
    while (timers.length) clearInterval(timers.pop());
  }

  /** "https://netflix.com/xyz" -> "netflix.com" */
  function watchHost(url) {
    try {
      return new URL(String(url)).hostname.replace(/^www\./i, "");
    } catch (_) {
      return "web";
    }
  }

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
        (banner ? '<img src="' + esc(banner) + '" alt="" draggable="false">' : "") +
        '<div class="hero__scrim"></div>' +
        '<div class="hero__content">' +
          '<span class="hero__eyebrow">' + (anime.isFavorite ? "Tuyển chọn yêu thích" : "Trong archive của bạn") + "</span>" +
          '<h1 class="hero__title">' + esc(anime.title) + "</h1>" +
          (anime.altTitle ? '<p class="hero__alt">' + esc(anime.altTitle) + "</p>" : "") +
          '<div class="hero__meta">' +
            A.ui.badge(anime.status) +
            meta.map((m) => '<span class="tag">' + esc(m) + "</span>").join("") +
            (anime.rating != null ? '<span class="tag" style="color:#ffd79a">' + icon("star") + " " + anime.rating.toFixed(1) + "</span>" : "") +
          "</div>" +
          (anime.synopsis ? '<p class="hero__synopsis">' + esc(anime.synopsis) + "</p>" : "") +
          (anime.totalEpisodes
            ? '<div class="hero__progress"><div class="bar"><div class="bar__fill" style="width:' +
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

  function dashboard() {
    const stats = A.state.stats();
    const featured = A.state.featured(4);
    const continueList = A.state.continueWatching(4);
    const recent = A.state.recentlyAdded(14);

    if (!A.state.items.length) {
      return {
        html:
          '<div class="view__inner">' +
            '<div style="padding:26px 0 8px">' +
              '<p class="hero__eyebrow" style="color:var(--violet-bright)">An Archive Collection</p>' +
              '<h1 class="page-title" style="margin-top:10px">Archive Of Người Tình Mùa Hạ</h1>' +
              '<p class="page-sub">Một không gian lưu trữ riêng cho những câu chuyện bạn không muốn quên. ' +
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
      "</div>";

    const continueHtml = continueList.length
      ? '<section class="page-block">' +
          '<div class="section-head">' +
            '<h2 class="section-head__title">Xem tiếp</h2>' +
            '<span class="section-head__sub">' + continueList.length + " bộ đang dở</span>" +
            '<div class="section-head__actions">' +
              '<a class="btn btn--sm btn--ghost" href="#/watching">Xem tất cả' + icon("chevron") + "</a>" +
            "</div>" +
          "</div>" +
          '<div class="continue-list">' +
            continueList.map((a) => {
              const p = U.progressOf(a);
              return '<div class="continue-row" data-anime="' + a.id + '" role="button" tabindex="0">' +
                '<div class="continue-row__thumb">' + A.ui.posterBlock(a, true) + "</div>" +
                '<div class="continue-row__body">' +
                  '<div class="continue-row__title">' + esc(a.title) + "</div>" +
                  '<div class="continue-row__meta">' +
                    "<span>" + esc(p.label || "0 tập") + " tập</span>" +
                    (a.releaseYear ? "<span>· " + a.releaseYear + "</span>" : "") +
                    (a.rating != null ? '<span class="rating">' + icon("star") + a.rating.toFixed(1) + "</span>" : "") +
                  "</div>" +
                  '<div class="bar"><div class="bar__fill" style="width:' + p.percent.toFixed(1) + '%"></div></div>' +
                "</div>" +
                '<div class="continue-row__actions" data-stop>' +
                  '<div class="stepper">' +
                    '<button type="button" data-action="progress-dec" data-id="' + a.id + '" aria-label="Giảm tập"' +
                      (a.currentEpisode <= 0 ? " disabled" : "") + ">" + icon("minus") + "</button>" +
                    "<span>" + a.currentEpisode + "/" + (a.totalEpisodes || "?") + "</span>" +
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
      ? '<section class="page-block">' +
          '<div class="section-head">' +
            '<h2 class="section-head__title">Mới thêm gần đây</h2>' +
            '<span class="section-head__sub">' + recent.length + " bộ</span>" +
            '<div class="section-head__actions">' +
              '<a class="btn btn--sm btn--ghost" href="#/collection">Toàn bộ thư viện' + icon("chevron") + "</a>" +
            "</div>" +
          "</div>" +
          '<div class="rail-row__wrap">' +
            '<button type="button" class="rail-row__nav rail-row__nav--prev" data-rail="prev" aria-label="Trước">' + icon("chevron") + "</button>" +
            '<div class="rail-row" id="recentRail">' + recent.map((a, i) => A.ui.card(a, i)).join("") + "</div>" +
            '<button type="button" class="rail-row__nav rail-row__nav--next" data-rail="next" aria-label="Sau">' + icon("chevron") + "</button>" +
          "</div>" +
        "</section>"
      : "";

    return {
      html: '<div class="view__inner">' + heroHtml + statHtml + continueHtml + recentHtml + "</div>",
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

          dots.forEach((dot) => {
            dot.addEventListener("click", () => {
              show(Number(dot.dataset.dot));
              restart();
            });
          });
          hero.addEventListener("mouseenter", () => { hovered = true; });
          hero.addEventListener("mouseleave", () => { hovered = false; });

          const tick = () => { if (!hovered) show(index + 1); };
          const restart = () => {
            clearTimers();
            if (slides.length > 1) {
              timers.push(setInterval(tick, 8500));
            }
          };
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

  /* ==========================================================================
     Library pages (collection / watching / completed / plan / favorites)
     ========================================================================== */

  const LIBRARY_CONFIG = {
    collection: { title: "My Collection", sub: "Toàn bộ câu chuyện bạn đã lưu giữ, trong một khung hình.", fixed: null },
    watching: { title: "Watching", sub: "Những bộ đang dở — cập nhật tiến độ ngay trên thẻ.", fixed: "watching" },
    completed: { title: "Completed", sub: "Đã đi hết câu chuyện. Những bộ phim đã khép lại.", fixed: "completed" },
    plan: { title: "Plan to Watch", sub: "Danh sách chờ — cho một đêm mất ngủ nào đó.", fixed: "plan" },
    favorites: { title: "Favorites", sub: "Những bộ bạn sẽ giới thiệu cho người khác.", fixed: "favorites" },
  };

  /** Route presets — applied once when entering a route, so chips stay free afterwards. */
  function routeFilter(route) {
    const config = LIBRARY_CONFIG[route];
    if (!config) return null;
    return config.fixed || "all";
  }

  function toolbarHtml(count, canGroup, grouped) {
    const ui = A.state.ui;
    const statusOptions = [
      ["all", "Tất cả"],
      ["watching", "Watching"],
      ["completed", "Completed"],
      ["plan", "Plan to Watch"],
      ["favorites", "Favorites"],
    ];
    const tally = A.state.stats();
    const counts = {
      all: tally.total, watching: tally.watching, completed: tally.completed, plan: tally.plan, favorites: tally.favorites,
    };
    const genres = A.state.genreTally();

    return (
      '<div class="toolbar">' +
        '<div class="chips" id="statusChips">' +
          statusOptions.map(([value, label]) =>
            '<button type="button" class="chip' + (ui.status === value ? " is-active" : "") + '" data-filter-status="' + value + '">' +
              esc(label) + "<em>" + counts[value] + "</em></button>"
          ).join("") +
        "</div>" +
        '<div class="toolbar__spacer"></div>' +
        (canGroup
          ? '<button type="button" class="chip chip--toggle' + (grouped ? " is-active" : "") + '" id="groupToggle" ' +
              'aria-pressed="' + (grouped ? "true" : "false") + '" title="Gom các phần của cùng một bộ thành một thẻ">' +
              icon("layers") + "Gom theo bộ</button>"
          : "") +
        (genres.length
          ? '<select class="select select--bare" id="genreFilter" aria-label="Lọc theo thể loại">' +
            '<option value="all">Mọi thể loại</option>' +
            genres.map((g) => '<option value="' + esc(g.name) + '"' + (ui.genre === g.name ? " selected" : "") + ">" +
              esc(g.name) + " (" + g.count + ")</option>").join("") +
            "</select>"
          : "") +
        '<select class="select select--bare" id="sortSelect" aria-label="Sắp xếp">' +
          Object.keys(A.state.SORTS).map((key) =>
            '<option value="' + key + '"' + (ui.sort === key ? " selected" : "") + ">" +
              esc(A.state.SORTS[key].label) + "</option>").join("") +
        "</select>" +
        '<div class="view-toggle" id="viewToggle">' +
          '<button type="button" data-view="grid" class="' + (ui.view === "grid" ? "is-active" : "") +
            '" aria-label="Dạng lưới">' + icon("grid") + "</button>" +
          '<button type="button" data-view="list" class="' + (ui.view === "list" ? "is-active" : "") +
            '" aria-label="Dạng danh sách">' + icon("list") + "</button>" +
        "</div>" +
        '<span class="toolbar__count">' + count + " bộ</span>" +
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
      '<div class="continue-row" data-anime="' + anime.id + '" role="button" tabindex="0">' +
        '<div class="continue-row__thumb">' + A.ui.posterBlock(anime, true) + "</div>" +
        '<div class="continue-row__body">' +
          '<div class="continue-row__title">' + esc(anime.title) +
            (anime.isFavorite ? ' <span style="color:#ff8fb0">' + icon("heart") + "</span>" : "") + "</div>" +
          '<div class="continue-row__meta">' +
            "<span>" + esc(meta.join(" · ")) + "</span>" +
            (genres ? "<span>· " + esc(genres) + "</span>" : "") +
            (anime.rating != null ? '<span class="rating">' + icon("star") + anime.rating.toFixed(1) + "</span>" : "") +
          "</div>" +
          (anime.totalEpisodes
            ? '<div class="bar bar--inline"><div class="bar__fill" style="width:' + p.percent.toFixed(1) + '%"></div></div>'
            : "") +
        "</div>" +
        '<div class="continue-row__actions" data-stop>' +
          A.ui.badge(anime.status) +
          '<div class="stepper">' +
            '<button type="button" data-action="progress-dec" data-id="' + anime.id + '" aria-label="Giảm tập"' +
              (anime.currentEpisode <= 0 ? " disabled" : "") + ">" + icon("minus") + "</button>" +
            "<span>" + anime.currentEpisode + "/" + (anime.totalEpisodes || "?") + "</span>" +
            '<button type="button" data-action="progress-inc" data-id="' + anime.id + '" aria-label="Tăng tập"' +
              (anime.totalEpisodes && anime.currentEpisode >= anime.totalEpisodes ? " disabled" : "") + ">" + icon("plus") + "</button>" +
          "</div>" +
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
    return order.map((key) => map.get(key));
  }

  function libraryPage(route) {
    const config = LIBRARY_CONFIG[route] || LIBRARY_CONFIG.collection;
    const ui = A.state.ui;
    const rows = A.state.query();
    const keyCount = new Map();
    rows.forEach((a) => {
      const key = U.normalizeText(a.seriesTitle || a.title);
      keyCount.set(key, (keyCount.get(key) || 0) + 1);
    });
    const canGroup = ui.view === "grid" && Array.from(keyCount.values()).some((n) => n > 1);
    const grouped = Boolean(ui.group) && canGroup;
    const groups = grouped ? collapseSeries(rows) : null;
    const headings = [];
    if (ui.genre !== "all") headings.push("thể loại " + ui.genre);
    const filtered = Boolean(ui.search.trim()) || (config.fixed ? false : ui.status !== "all") || ui.genre !== "all";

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
        text: filtered
          ? "Thử từ khoá khác, hoặc bỏ bộ lọc để xem toàn bộ thư viện."
          : "Mục này chưa có bộ nào. Hãy xem các bộ đang xem hoặc thêm bộ mới.",
        actionHtml: '<button type="button" class="btn btn--ghost" data-action="reset-filters">' +
          icon("close") + "Bỏ bộ lọc</button>",
      });
    } else if (ui.view === "list") {
      body = '<div class="continue-list">' + rows.map(listRow).join("") + "</div>";
    } else {
      const cards = groups
        ? groups.map((group, i) => A.ui.card(group.anime, i, { partCount: group.count, seriesKey: group.key })).join("")
        : rows.map((a, i) => A.ui.card(a, i)).join("");
      body = '<div class="poster-grid' + (config.fixed === "favorites" ? " poster-grid--wide" : "") + '">' + cards + "</div>";
    }

    return {
      html:
        '<div class="view__inner">' +
          '<div class="page-head">' +
            '<div><h1 class="page-title">' + esc(config.title) + "</h1>" +
              '<p class="page-sub">' + esc(config.sub) + "</p>" +
              (headings.length ? '<p class="page-sub" style="margin-top:4px;color:var(--violet-bright)">Đang lọc theo ' + esc(headings.join(", ")) + "</p>" : "") +
            "</div>" +
            '<div class="page-head__meta">' +
              '<div class="page-head__stat"><b>' + (groups ? groups.length : rows.length) + "</b><span>" +
                (filtered ? "kết quả" : groups ? "bộ phim" : "bộ") + "</span></div>" +
              '<div class="page-head__stat"><b>' + U.formatNumber(A.state.stats().favorites) + "</b><span>yêu thích</span></div>" +
            "</div>" +
          "</div>" +
          toolbarHtml(groups ? groups.length : rows.length, canGroup, grouped) +
          body +
        "</div>",
      mount(root) {
        const statusChips = root.querySelector("#statusChips");
        if (statusChips) {
          statusChips.addEventListener("click", (event) => {
            const btn = event.target.closest("[data-filter-status]");
            if (!btn) return;
            A.app.setUi({ status: btn.dataset.filterStatus });
          });
        }
        const genre = root.querySelector("#genreFilter");
        if (genre) genre.addEventListener("change", () => A.app.setUi({ genre: genre.value }));
        const sort = root.querySelector("#sortSelect");
        if (sort) sort.addEventListener("change", () => A.app.setUi({ sort: sort.value }));
        const toggle = root.querySelector("#viewToggle");
        if (toggle) {
          toggle.addEventListener("click", (event) => {
            const btn = event.target.closest("[data-view]");
            if (btn) A.app.setUi({ view: btn.dataset.view });
          });
        }
        const groupToggle = root.querySelector("#groupToggle");
        if (groupToggle) {
          groupToggle.addEventListener("click", () => A.app.setUi({ group: !A.state.ui.group }));
        }
        const reset = root.querySelector('[data-action="reset-filters"]');
        if (reset) {
          reset.addEventListener("click", () => A.app.setUi({ status: "all", genre: "all", search: "" }));
        }
      },
    };
  }

  /* ==========================================================================
     Detail
     ========================================================================== */

  /** One row of a series album — shared by the detail rail and the album page. */
  function albumRow(part, active) {
    const thumb = A.media.url(part.posterThumbKey || part.posterKey);
    const progress = U.progressOf(part);
    const season = U.seasonLabel(part.season);
    const tagText = (part.extraTags || []).join(" · ");
    const meta = [season, tagText, part.releaseYear ? String(part.releaseYear) : ""].filter(Boolean).join(" · ");
    return (
      '<a class="album-row' + (active ? " is-active" : "") + '" href="#/anime/' + part.id + '"' +
        (active ? ' aria-current="page"' : "") + ">" +
        '<span class="album-row__poster">' +
          (thumb
            ? '<img src="' + esc(thumb) + '" alt="">'
            : "<span>" + esc(String(part.title || "?").trim().charAt(0).toUpperCase()) + "</span>") +
        "</span>" +
        '<span class="album-row__body">' +
          '<span class="album-row__top">' +
            '<span class="album-row__part">Phần ' + (part.partNumber || 1) + "</span>" +
            (meta ? '<span class="album-row__season">' + esc(meta) + "</span>" : "") +
            '<span class="album-row__state">' + esc(U.statusLabel(part.status)) + "</span>" +
          "</span>" +
          '<span class="album-row__title">' + esc(part.title) + "</span>" +
          (part.altTitle ? '<span class="album-row__alt">' + esc(part.altTitle) + "</span>" : "") +
          '<span class="album-row__bar"><i style="width:' + progress.percent.toFixed(1) + '%"></i></span>' +
        "</span>" +
        '<span class="album-row__side">' +
          '<span class="album-row__eps">' + (part.totalEpisodes ? part.currentEpisode + "/" + part.totalEpisodes : "?") + "</span>" +
          (part.rating != null ? '<span class="album-row__score">' + icon("star") + part.rating.toFixed(1) + "</span>" : "") +
        "</span>" +
        '<span class="album-row__chev">' + icon("chevron") + "</span>" +
      "</a>"
    );
  }

  /** Other parts of the same series — only rendered when there are any. */
  function seriesSection(anime) {
    const all = A.state.seriesOf(anime);
    if (all.length < 2) return "";
    return (
      '<section class="detail__section">' +
        '<div class="detail__section-head">' +
          '<h2 class="detail__section-title">Cùng bộ · ' + all.length + " phần</h2>" +
          '<a class="btn btn--sm btn--ghost" href="#/series/' + encodeURIComponent(A.state.seriesKey(anime)) + '">' +
            "Mở album" + icon("chevron") + "</a>" +
        "</div>" +
        '<div class="album-list">' + all.map((part) => albumRow(part, part.id === anime.id)).join("") + "</div>" +
      "</section>"
    );
  }

  /* ==========================================================================
     Album — one series, every part branching off it
     ========================================================================== */

  function seriesPage(rawKey) {
    let key = String(rawKey || "");
    try { key = decodeURIComponent(key); } catch (err) { /* keep raw */ }
    const parts = A.state.seriesByKey(key);

    if (!parts.length) {
      return {
        html: '<div class="view__inner">' + A.ui.emptyState({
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
    const nextPart = parts.reduce((n, p) => Math.max(n, Number(p.partNumber) || 1), 0) + 1;

    const chips = [
      '<span class="tag tag--part">' + parts.length + " phần</span>",
      totalEpisodes ? '<span class="tag">' + totalEpisodes + " tập</span>" : "",
      yearText ? '<span class="tag">' + esc(yearText) + "</span>" : "",
      '<span class="tag">' + done + "/" + parts.length + " hoàn thành</span>",
      avg != null ? '<span class="tag" style="color:#ffd79a">' + icon("star") + " " + avg.toFixed(1) + "/10</span>" : "",
    ].filter(Boolean).join("");

    return {
      html:
        '<div class="view__inner"><div class="album">' +
          '<a class="btn btn--ghost btn--sm" href="#/collection">' + icon("arrowLeft") + "Thư viện</a>" +
          '<header class="album__hero">' +
            '<p class="album__eyebrow">' + icon("layers") + "Album · " + parts.length + " phần</p>" +
            '<h1 class="album__title">' + esc(seriesTitle) + "</h1>" +
            '<div class="album__meta">' + chips + "</div>" +
            '<div class="album__progress">' +
              '<div class="bar bar--tall"><div class="bar__fill" style="width:' + percent.toFixed(1) + '%"></div></div>' +
              '<span>' + watched + " / " + (totalEpisodes || "?") + " tập</span>" +
            "</div>" +
            '<div class="album__actions">' +
              '<a class="btn btn--primary" href="#/anime/' + parts[0].id + '">' +
                icon("film") + "Mở phần đầu</a>" +
              '<button type="button" class="btn btn--ghost" data-action="add-part" data-series="' + esc(key) +
                '" data-series-name="' + esc(seriesTitle) + '" data-next-part="' + nextPart + '">' +
                icon("plus") + "Thêm phần mới</button>" +
            "</div>" +
          "</header>" +
          '<div class="album__list-head">' +
            "<h2>Các phần</h2>" +
            '<span>' + parts.length + " mục</span>" +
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
        html: '<div class="view__inner">' + A.ui.emptyState({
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
    const facts = [
      ["Bộ / Album", anime.seriesTitle && anime.seriesTitle !== anime.title ? anime.seriesTitle : "—"],
      ["Phần", "Phần " + (anime.partNumber || 1)],
      ["Mùa phát sóng", U.seasonLabel(anime.season) || "—"],
      ["Nhãn bổ sung", (anime.extraTags || []).join(" · ") || "—"],
      ["Năm phát hành", anime.releaseYear ? String(anime.releaseYear) : "—"],
      ["Số tập", anime.totalEpisodes ? anime.totalEpisodes + " tập" : "—"],
      ["Đang xem", anime.currentEpisode + " tập"],
      ["Trạng thái", U.statusLabel(anime.status)],
      ["Link xem", anime.watchUrl ? watchHost(anime.watchUrl) : "—"],
      ["Thêm vào archive", U.formatDate(anime.createdAt)],
      ["Cập nhật lần cuối", U.formatDate(anime.updatedAt)],
    ];

    return {
      html:
        '<div class="view__inner"><div class="detail">' +
          '<a class="btn btn--ghost btn--sm detail__back" href="#/collection">' + icon("arrowLeft") + "Thư viện</a>" +
          '<div class="detail__banner' + (banner ? "" : " detail__banner--plain") + '">' +
            (banner ? '<img src="' + esc(banner) + '" alt="">' : "") +
          "</div>" +
          '<div class="detail__grid">' +
            '<div>' +
              '<div class="detail__poster">' +
                (poster ? '<img src="' + esc(poster) + '" alt="Poster ' + esc(anime.title) + '">' : A.ui.posterBlock(anime, false)) +
              "</div>" +
              '<div class="detail__poster-actions">' +
                '<button type="button" class="btn btn--ghost btn--sm" data-action="edit" data-id="' + anime.id + '">' +
                  icon("edit") + "Sửa</button>" +
                '<button type="button" class="btn btn--sm ' + (anime.isFavorite ? "btn--soft" : "btn--ghost") +
                  '" data-action="fav" data-id="' + anime.id + '">' + icon("heart") +
                  (anime.isFavorite ? "Đã thích" : "Yêu thích") + "</button>" +
              "</div>" +
            "</div>" +
            '<div class="detail__head">' +
              '<h1 class="detail__title">' + esc(anime.title) + "</h1>" +
              (anime.altTitle ? '<p class="detail__alt">' + esc(anime.altTitle) + "</p>" : "") +
              '<div class="detail__meta">' +
                A.ui.badge(anime.status) +
                (anime.partNumber > 1 ? '<span class="tag tag--part">Phần ' + anime.partNumber + "</span>" : "") +
                (anime.releaseYear ? '<span class="tag">' + anime.releaseYear + "</span>" : "") +
                (anime.season ? '<span class="tag">' + esc(U.seasonLabel(anime.season)) + "</span>" : "") +
                (anime.extraTags || []).map((tag) => '<span class="tag tag--alt">' + esc(tag) + "</span>").join("") +
                (anime.totalEpisodes ? '<span class="tag">' + anime.totalEpisodes + " tập</span>" : "") +
                (anime.rating != null ? '<span class="tag" style="color:#ffd79a">' + icon("star") + " " + anime.rating.toFixed(1) + "/10</span>" : "") +
                (anime.genres || []).map((g) => '<span class="tag">' + esc(g) + "</span>").join("") +
              "</div>" +
              '<div class="detail__actions">' +
                (anime.watchUrl
                  ? '<a class="btn btn--primary" href="' + esc(anime.watchUrl) + '" target="_blank" rel="noopener noreferrer" data-stop>' +
                    icon("play") + "Xem trên " + esc(watchHost(anime.watchUrl)) + "</a>"
                  : "") +
                '<button type="button" class="btn ' + (anime.watchUrl ? "btn--ghost" : "btn--primary") + '" data-action="progress-inc" data-id="' + anime.id + '"' +
                  (anime.totalEpisodes && anime.currentEpisode >= anime.totalEpisodes ? " disabled" : "") + ">" +
                  icon("plus") + "Xem thêm một tập</button>" +
                (anime.status !== "completed"
                  ? '<button type="button" class="btn btn--soft" data-action="complete" data-id="' + anime.id + '">' +
                    icon("check") + "Đánh dấu hoàn thành</button>"
                  : '<button type="button" class="btn btn--ghost" data-action="reopen" data-id="' + anime.id + '">' +
                    icon("clock") + "Xem lại từ đầu</button>") +
                '<button type="button" class="btn btn--danger btn--icon" data-action="delete" data-id="' + anime.id + '" title="Xoá anime" aria-label="Xoá anime">' +
                  icon("trash") + "</button>" +
              "</div>" +
            "</div>" +
          "</div>" +

          '<div class="detail__body">' +
            '<div>' +
              '<section class="detail__section">' +
                '<h2 class="detail__section-title">Tóm tắt</h2>' +
                (anime.synopsis
                  ? '<p class="detail__text">' + esc(anime.synopsis) + "</p>"
                  : '<p class="detail__text detail__text--muted">Chưa có tóm tắt cho bộ này.</p>') +
              "</section>" +
              '<section class="detail__section">' +
                '<h2 class="detail__section-title">Ghi chú cá nhân</h2>' +
                (anime.notes
                  ? '<div class="notes-card">' + esc(anime.notes) + "</div>"
                  : '<p class="detail__text detail__text--muted">Chưa có ghi chú. Nhấn “Sửa” để viết lại cảm nhận của bạn.</p>') +
              "</section>" +
            "</div>" +
            '<div>' +
              '<section class="detail__section">' +
                '<h2 class="detail__section-title">Tiến độ</h2>' +
                '<div class="panel progress-panel">' +
                  '<div class="progress-panel__top">' +
                    '<div class="progress-panel__num">' + anime.currentEpisode +
                      "<small>/ " + (anime.totalEpisodes || "?") + " tập</small></div>" +
                    (anime.rating != null
                      ? '<div class="rating-display"><span class="rating-display__num">' + anime.rating.toFixed(1) +
                        "<small>/10</small></span></div>"
                      : '<span class="tag">Chưa chấm điểm</span>') +
                  "</div>" +
                  '<div class="bar bar--tall"><div class="bar__fill" style="width:' + progress.percent.toFixed(1) + '%"></div></div>' +
                  '<div class="progress-panel__controls">' +
                    '<div class="stepper">' +
                      '<button type="button" data-action="progress-dec" data-id="' + anime.id + '" aria-label="Giảm tập"' +
                        (anime.currentEpisode <= 0 ? " disabled" : "") + ">" + icon("minus") + "</button>" +
                      "<span>" + anime.currentEpisode + " / " + (anime.totalEpisodes || "?") + "</span>" +
                      '<button type="button" data-action="progress-inc" data-id="' + anime.id + '" aria-label="Tăng tập"' +
                        (anime.totalEpisodes && anime.currentEpisode >= anime.totalEpisodes ? " disabled" : "") + ">" + icon("plus") + "</button>" +
                    "</div>" +
                    '<input class="input" type="number" min="0" max="' + (anime.totalEpisodes || 5000) +
                      '" value="' + anime.currentEpisode + '" id="progressInput" aria-label="Tập hiện tại" />' +
                    '<button type="button" class="btn btn--sm btn--ghost" data-action="progress-set" data-id="' + anime.id + '">Đặt</button>' +
                  "</div>" +
                "</div>" +
              "</section>" +
              '<section class="detail__section">' +
                '<h2 class="detail__section-title">Thông tin</h2>' +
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
              A.app.setProgress(anime.id, input.value);
            }
          });
        }
      },
    };
  }

  /* ==========================================================================
     Profile — owner bio, avatar, links
     ========================================================================== */

  function profile() {
    const settings = A.settings.get();
    const p = settings.profile;
    const avatar = A.settings.avatarUrl();
    const cover = A.settings.bannerUrl();
    const stats = A.state.stats();
    const links = (p.links || []).filter((link) => A.settings.safeUrl(link.url));
    const initial = String(p.name || "Q").trim().charAt(0).toUpperCase() || "Q";

    const linkHtml = links.length
      ? links.map((link) =>
          '<a class="profile__link" href="' + esc(A.settings.safeUrl(link.url)) + '" target="_blank" rel="noopener noreferrer">' +
            icon("link") + "<span>" + esc(link.label || A.settings.safeUrl(link.url)) + "</span>" +
            icon("external", "profile__link-out") +
          "</a>"
        ).join("")
      : '<p class="profile__empty">Chưa có liên kết nào. Thêm trong “Chỉnh sửa profile”.</p>';

    return {
      html:
        '<div class="view__inner"><div class="profile">' +
          '<div class="profile__banner' + (cover ? " has-cover" : "") + '" style="' + A.settings.bannerStyle(p) + '">' +
            (cover ? '<img class="profile__cover" src="' + esc(cover) + '" alt="">' : "") +
            '<button type="button" class="btn btn--sm btn--ghost profile__cover-btn" data-action="edit-profile">' +
              icon("image") + (cover ? "Chỉnh ảnh bìa" : "Thêm ảnh bìa") + "</button>" +
          "</div>" +
          '<div class="profile__head">' +
            '<div class="profile__avatar' + (avatar ? " has-image" : "") + '">' +
              (avatar ? '<img src="' + esc(avatar) + '" alt="Ảnh đại diện">' : "<span>" + esc(initial) + "</span>") +
            "</div>" +
            '<div class="profile__id">' +
              '<h1 class="profile__name">' + esc(p.name || "Chưa đặt tên") + "</h1>" +
              '<p class="profile__handle">' +
                (p.handle ? esc(p.handle) : "") +
                (p.handle && p.location ? ' <span class="profile__dot">·</span> ' : "") +
                (p.location ? esc(p.location) : "") +
              "</p>" +
            "</div>" +
            '<div class="profile__actions">' +
              '<button type="button" class="btn btn--primary" data-action="edit-profile">' + icon("edit") + "Chỉnh sửa profile</button>" +
            "</div>" +
          "</div>" +

          '<div class="profile__grid">' +
            '<section class="panel profile__card profile__card--wide">' +
              '<h2 class="profile__card-title">Giới thiệu</h2>' +
              (p.bio
                ? '<p class="profile__bio">' + esc(p.bio) + "</p>"
                : '<p class="profile__empty">Chưa có giới thiệu.</p>') +
              (p.quote ? '<blockquote class="profile__quote">' + esc(p.quote) + "</blockquote>" : "") +
            "</section>" +

            '<section class="panel profile__card">' +
              '<h2 class="profile__card-title">Thống kê</h2>' +
              '<div class="profile__stats">' +
                '<div><b>' + U.formatNumber(stats.total) + "</b><span>anime</span></div>" +
                '<div><b>' + U.formatNumber(stats.completed) + "</b><span>hoàn thành</span></div>" +
                '<div><b>' + U.formatNumber(stats.favorites) + "</b><span>yêu thích</span></div>" +
              "</div>" +
              (p.joined ? '<p class="profile__joined">Thành lập ' + esc(p.joined) + "</p>" : "") +
            "</section>" +

            '<section class="panel profile__card">' +
              '<h2 class="profile__card-title">Liên kết</h2>' +
              '<div class="profile__links">' + linkHtml + "</div>" +
            "</section>" +
          "</div>" +
        "</div></div>",
      mount(root) {
        root.querySelectorAll('[data-action="edit-profile"]').forEach((btn) => {
          btn.addEventListener("click", () => openProfileEditor());
        });
      },
    };
  }

  function openProfileEditor() {
    const settings = A.settings.get();
    const p = JSON.parse(JSON.stringify(settings.profile));
    const links = (p.links || []).map((link) => ({ label: link.label || "", url: link.url || "" }));
    let draftAvatar = p.avatarKey || null;
    let draftBanner = p.bannerKey || null;
    let draftCrop = {
      x: Number(p.bannerFocusX) || 50,
      y: Number(p.bannerFocusY) || 40,
      zoom: Number(p.bannerZoom) || 100,
      height: Number(p.bannerHeight) || 200,
    };
    let sessionKeys = new Set();
    let busy = false;

    function avatarPreview() {
      const url = draftAvatar ? A.media.url(draftAvatar) : "";
      return url
        ? '<img src="' + esc(url) + '" alt="">'
        : '<span class="avatar-drop__initial">' + esc(String(p.name || "Q").trim().charAt(0).toUpperCase() || "Q") + "</span>";
    }

    function cropStyle() {
      return "object-position:" + draftCrop.x + "% " + draftCrop.y + "%;transform:scale(" + (draftCrop.zoom / 100) + ")";
    }

    function bannerPreview() {
      const url = draftBanner ? A.media.url(draftBanner) : "";
      return url
        ? '<img src="' + esc(url) + '" alt="" style="' + cropStyle() + '">'
        : '<span class="banner-drop__empty">' + icon("image") + "Chưa có ảnh bìa · kéo các thanh bên dưới để căn</span>";
    }

    function linkRows() {
      if (!links.length) {
        return '<p class="field__hint">Chưa có liên kết. Nhấn “Thêm liên kết”.</p>';
      }
      return links.map((link, index) =>
        '<div class="link-row" data-link="' + index + '">' +
          '<input class="input link-row__label" data-link-label maxlength="40" placeholder="Tên (Instagram…)" value="' + esc(link.label) + '" />' +
          '<input class="input link-row__url" data-link-url maxlength="500" placeholder="https://…" value="' + esc(link.url) + '" />' +
          '<button type="button" class="icon-btn link-row__remove" data-link-remove="' + index + '" aria-label="Xoá liên kết">' + icon("trash") + "</button>" +
        "</div>"
      ).join("");
    }

    const dialog = A.ui.modal({
      size: "wide",
      html:
        '<div class="modal__head">' +
          '<div class="modal__titles">' +
            '<h2 class="modal__title">Chỉnh sửa profile</h2>' +
            '<p class="modal__sub">Thông tin này chỉ lưu trên máy bạn.</p>' +
          "</div>" +
          '<button type="button" class="icon-btn modal__close" data-close aria-label="Đóng">' + icon("close") + "</button>" +
        "</div>" +
        '<div class="modal__body"><div class="profile-form">' +
          '<div class="banner-drop' + (draftBanner ? " has-image" : "") + '" data-banner-drop role="group" aria-label="Ảnh bìa">' +
            '<div class="banner-drop__inner" id="bannerInner">' + bannerPreview() + "</div>" +
            '<button type="button" class="banner-drop__hint" id="bannerPick">' + icon("image") + "Đổi ảnh bìa</button>" +
          "</div>" +
          '<div class="banner-drop__bar">' +
            '<span class="field__hint">Kéo ảnh trong khung để căn, lăn chuột để phóng — như đổi ảnh bìa Facebook. Thanh bên dưới để chỉnh chính xác.</span>' +
            '<button type="button" class="btn btn--sm btn--ghost" id="bannerClear">Bỏ ảnh bìa</button>' +
            '<input type="file" id="bannerFile" accept="image/*" hidden />' +
          "</div>" +
          '<div class="banner-tune" id="bannerTune">' +
            '<div class="banner-tune__head">' +
              '<span class="field__label">Căn ảnh bìa</span>' +
              '<span class="banner-tune__info" id="bannerTuneInfo"></span>' +
              '<button type="button" class="btn btn--sm btn--ghost" id="cropReset">Mặc định</button>' +
            "</div>" +
            '<div class="banner-tune__grid">' +
              '<label class="tune-row"><span>Ngang</span><input type="range" id="cropX" min="0" max="100" step="1" /><output id="cropXOut"></output></label>' +
              '<label class="tune-row"><span>Dọc</span><input type="range" id="cropY" min="0" max="100" step="1" /><output id="cropYOut"></output></label>' +
              '<label class="tune-row"><span>Phóng</span><input type="range" id="cropZoom" min="100" max="220" step="1" /><output id="cropZoomOut"></output></label>' +
              '<label class="tune-row"><span>Chiều cao</span><input type="range" id="cropHeight" min="140" max="340" step="10" /><output id="cropHeightOut"></output></label>' +
            "</div>" +
          "</div>" +
          '<div class="profile-form__side">' +
            '<div class="avatar-drop" data-avatar-drop role="button" tabindex="0" aria-label="Chọn ảnh đại diện">' +
              '<div class="avatar-drop__inner" id="avatarInner">' + avatarPreview() + "</div>" +
              '<span class="avatar-drop__hint">' + icon("image") + "Đổi ảnh</span>" +
            "</div>" +
            '<button type="button" class="btn btn--sm btn--ghost" id="avatarClear">Bỏ ảnh</button>' +
            '<input type="file" id="avatarFile" accept="image/*" hidden />' +
          "</div>" +
          '<div class="profile-form__main">' +
            '<div class="form-row form-row--2">' +
              '<div class="field"><label class="field__label" for="p-name">Tên hiển thị</label>' +
                '<input class="input" id="p-name" maxlength="60" value="' + esc(p.name) + '" data-autofocus /></div>' +
              '<div class="field"><label class="field__label" for="p-handle">Handle</label>' +
                '<input class="input" id="p-handle" maxlength="40" placeholder="@quangz" value="' + esc(p.handle) + '" /></div>' +
            "</div>" +
            '<div class="form-row form-row--2">' +
              '<div class="field"><label class="field__label" for="p-location">Vị trí</label>' +
                '<input class="input" id="p-location" maxlength="60" placeholder="Việt Nam" value="' + esc(p.location) + '" /></div>' +
              '<div class="field"><label class="field__label" for="p-joined">Hoạt động từ</label>' +
                '<input class="input" id="p-joined" maxlength="20" placeholder="2026" value="' + esc(p.joined) + '" /></div>' +
            "</div>" +
            '<div class="field"><label class="field__label" for="p-bio">Giới thiệu</label>' +
              '<textarea class="textarea" id="p-bio" rows="4" maxlength="2000">' + esc(p.bio) + "</textarea></div>" +
            '<div class="field"><label class="field__label" for="p-quote">Câu nói yêu thích</label>' +
              '<input class="input" id="p-quote" maxlength="240" placeholder="Một câu bạn muốn đặt ở đây…" value="' + esc(p.quote) + '" /></div>' +
            '<div class="field">' +
              '<div class="field__row"><span class="field__label">Liên kết</span>' +
                '<button type="button" class="btn btn--sm btn--ghost" id="addLink">' + icon("plus") + "Thêm liên kết</button></div>" +
              '<div class="link-list" id="linkList">' + linkRows() + "</div>" +
            "</div>" +
          "</div>" +
        "</div></div>" +
        '<div class="modal__foot">' +
          '<span class="spacer"></span>' +
          '<button type="button" class="btn btn--ghost" data-close>Huỷ</button>' +
          '<button type="button" class="btn btn--primary" id="profileSave">' + icon("check") + "Lưu profile</button>" +
        "</div>",
      onClose() {
        if (!saved) {
          sessionKeys.forEach((key) => {
            A.db.deleteAsset(key).catch(() => {});
            A.media.forget(key);
          });
          sessionKeys.clear();
        }
      },
    });

    const panel = dialog.panel;
    const linkList = panel.querySelector("#linkList");
    const avatarInner = panel.querySelector("#avatarInner");
    const avatarFile = panel.querySelector("#avatarFile");
    const bannerInner = panel.querySelector("#bannerInner");
    const bannerFile = panel.querySelector("#bannerFile");
    const bannerDrop = panel.querySelector("[data-banner-drop]");
    const cropInputs = {
      x: panel.querySelector("#cropX"),
      y: panel.querySelector("#cropY"),
      zoom: panel.querySelector("#cropZoom"),
      height: panel.querySelector("#cropHeight"),
    };
    const cropOuts = {
      x: panel.querySelector("#cropXOut"),
      y: panel.querySelector("#cropYOut"),
      zoom: panel.querySelector("#cropZoomOut"),
      height: panel.querySelector("#cropHeightOut"),
    };
    const cropInfo = panel.querySelector("#bannerTuneInfo");

    function syncCrop() {
      cropOuts.x.textContent = draftCrop.x + "%";
      cropOuts.y.textContent = draftCrop.y + "%";
      cropOuts.zoom.textContent = draftCrop.zoom + "%";
      cropOuts.height.textContent = draftCrop.height + "px";
      cropInfo.textContent = draftBanner ? "Đang áp dụng" : "Chưa có ảnh";
      bannerDrop.classList.toggle("has-image", !!draftBanner);
      bannerDrop.style.height = draftCrop.height + "px";
      const img = bannerInner.querySelector("img");
      if (img) {
        img.style.objectPosition = draftCrop.x + "% " + draftCrop.y + "%";
        img.style.transform = "scale(" + draftCrop.zoom / 100 + ")";
      }
    }

    /* Drag the cover with the pointer, wheel to zoom — the whole frame is the
       control, the sliders below stay as the precise fallback. */
    function clampCrop() {
      draftCrop.x = Math.round(Math.min(100, Math.max(0, draftCrop.x)));
      draftCrop.y = Math.round(Math.min(100, Math.max(0, draftCrop.y)));
      draftCrop.zoom = Math.round(Math.min(220, Math.max(100, draftCrop.zoom)));
      cropInputs.x.value = String(draftCrop.x);
      cropInputs.y.value = String(draftCrop.y);
      cropInputs.zoom.value = String(draftCrop.zoom);
      syncCrop();
    }

    let bannerDrag = null;

    bannerDrop.addEventListener("pointerdown", (event) => {
      if (!draftBanner || event.button !== 0) return;
      if (event.target.closest("#bannerPick")) return;
      const rect = bannerDrop.getBoundingClientRect();
      bannerDrag = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        focusX: draftCrop.x,
        focusY: draftCrop.y,
        width: Math.max(1, rect.width),
        height: Math.max(1, rect.height),
      };
      bannerDrop.classList.add("is-dragging");
      bannerDrop.setPointerCapture(event.pointerId);
      event.preventDefault();
    });

    bannerDrop.addEventListener("pointermove", (event) => {
      if (!bannerDrag || event.pointerId !== bannerDrag.id) return;
      // divide by zoom so a magnified image pans at the speed of the visible crop
      const zoom = draftCrop.zoom / 100;
      const dx = ((event.clientX - bannerDrag.startX) / bannerDrag.width) * 100 / zoom;
      const dy = ((event.clientY - bannerDrag.startY) / bannerDrag.height) * 100 / zoom;
      draftCrop.x = bannerDrag.focusX - dx;
      draftCrop.y = bannerDrag.focusY - dy;
      clampCrop();
    });

    function endBannerDrag(event) {
      if (!bannerDrag) return;
      if (event && event.pointerId !== undefined && event.pointerId !== bannerDrag.id) return;
      bannerDrag = null;
      bannerDrop.classList.remove("is-dragging");
    }
    bannerDrop.addEventListener("pointerup", endBannerDrag);
    bannerDrop.addEventListener("pointercancel", endBannerDrag);
    bannerDrop.addEventListener("losepointercapture", endBannerDrag);

    bannerDrop.addEventListener("wheel", (event) => {
      if (!draftBanner) return;
      event.preventDefault();
      draftCrop.zoom -= Math.sign(event.deltaY) * 5;
      clampCrop();
    }, { passive: false });

    Object.keys(cropInputs).forEach((key) => {
      const input = cropInputs[key];
      input.value = String(draftCrop[key]);
      input.addEventListener("input", () => {
        draftCrop[key] = Number(input.value);
        syncCrop();
      });
    });

    panel.querySelector("#cropReset").addEventListener("click", () => {
      draftCrop = { x: 50, y: 40, zoom: 100, height: 200 };
      Object.keys(cropInputs).forEach((key) => { cropInputs[key].value = String(draftCrop[key]); });
      syncCrop();
    });
    syncCrop();

    function rerenderLinks() {
      linkList.innerHTML = linkRows();
    }

    linkList.addEventListener("input", (event) => {
      const row = event.target.closest("[data-link]");
      if (!row) return;
      const index = Number(row.dataset.link);
      if (!links[index]) return;
      if (event.target.hasAttribute("data-link-label")) links[index].label = event.target.value;
      if (event.target.hasAttribute("data-link-url")) links[index].url = event.target.value;
    });

    linkList.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-link-remove]");
      if (!btn) return;
      links.splice(Number(btn.dataset.linkRemove), 1);
      rerenderLinks();
    });

    panel.querySelector("#addLink").addEventListener("click", () => {
      links.push({ label: "", url: "" });
      rerenderLinks();
      const inputs = linkList.querySelectorAll("[data-link-url]");
      if (inputs.length) inputs[inputs.length - 1].focus();
    });

    panel.querySelector("[data-avatar-drop]").addEventListener("click", () => avatarFile.click());
    panel.querySelector("[data-avatar-drop]").addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); avatarFile.click(); }
    });

    panel.querySelector("[data-banner-drop]").addEventListener("click", () => {
      if (!draftBanner) bannerFile.click();
    });
    panel.querySelector("#bannerPick").addEventListener("click", (event) => {
      event.stopPropagation();
      bannerFile.click();
    });

    panel.querySelector("#bannerClear").addEventListener("click", () => {
      if (draftBanner && sessionKeys.has(draftBanner)) {
        A.db.deleteAsset(draftBanner).catch(() => {});
        A.media.forget(draftBanner);
        sessionKeys.delete(draftBanner);
      }
      draftBanner = null;
      bannerInner.innerHTML = bannerPreview();
      syncCrop();
    });

    bannerFile.addEventListener("change", async () => {
      const file = bannerFile.files && bannerFile.files[0];
      bannerFile.value = "";
      if (!file || busy) return;
      busy = true;
      try {
        const result = await A.db.importImage(file, "banner");
        sessionKeys.add(result.key);
        if (draftBanner && sessionKeys.has(draftBanner)) {
          A.db.deleteAsset(draftBanner).catch(() => {});
          A.media.forget(draftBanner);
          sessionKeys.delete(draftBanner);
        }
        draftBanner = result.key;
        bannerInner.innerHTML = bannerPreview();
      syncCrop();
        A.ui.toast("Đã cập nhật ảnh bìa.", "good");
      } catch (err) {
        A.ui.toast(err.message || "Không xử lý được ảnh.", "bad");
      } finally {
        busy = false;
      }
    });

    panel.querySelector("#avatarClear").addEventListener("click", () => {
      if (draftAvatar && sessionKeys.has(draftAvatar)) {
        A.db.deleteAsset(draftAvatar).catch(() => {});
        A.media.forget(draftAvatar);
        sessionKeys.delete(draftAvatar);
      }
      draftAvatar = null;
      avatarInner.innerHTML = avatarPreview();
    });

    avatarFile.addEventListener("change", async () => {
      const file = avatarFile.files && avatarFile.files[0];
      avatarFile.value = "";
      if (!file || busy) return;
      busy = true;
      try {
        const result = await A.db.importImage(file, "avatar");
        sessionKeys.add(result.key);
        if (draftAvatar && sessionKeys.has(draftAvatar)) {
          A.db.deleteAsset(draftAvatar).catch(() => {});
          A.media.forget(draftAvatar);
          sessionKeys.delete(draftAvatar);
        }
        draftAvatar = result.key;
        avatarInner.innerHTML = avatarPreview();
        A.ui.toast("Đã cập nhật ảnh đại diện.", "good");
      } catch (err) {
        A.ui.toast(err.message || "Không xử lý được ảnh.", "bad");
      } finally {
        busy = false;
      }
    });

    let saved = false;

    panel.querySelector("#profileSave").addEventListener("click", () => {
      const next = {
        name: panel.querySelector("#p-name").value.trim(),
        handle: panel.querySelector("#p-handle").value.trim(),
        location: panel.querySelector("#p-location").value.trim(),
        joined: panel.querySelector("#p-joined").value.trim(),
        bio: panel.querySelector("#p-bio").value,
        quote: panel.querySelector("#p-quote").value.trim(),
        avatarKey: draftAvatar,
        bannerKey: draftBanner,
        bannerFocusX: draftCrop.x,
        bannerFocusY: draftCrop.y,
        bannerZoom: draftCrop.zoom,
        bannerHeight: draftCrop.height,
        links: links.filter((link) => String(link.url).trim() || String(link.label).trim()),
      };
      saved = true;
      sessionKeys.clear();
      [p.avatarKey, p.bannerKey].forEach((key) => {
        if (key && key !== draftAvatar && key !== draftBanner) {
          A.db.deleteAsset(key).catch(() => {});
          A.media.forget(key);
        }
      });
      A.settings.setProfile(next);
      A.ui.toast("Đã lưu profile.", "good");
      dialog.close();
      A.app.refresh();
    });
  }

  /* ==========================================================================
     Settings
     ========================================================================== */

  function iconMarkupPreview() {
    const brand = A.settings.get().brand;
    const url = brand.iconKey ? A.media.url(brand.iconKey) : "";
    return url ? '<img src="' + esc(url) + '" alt="">' : esc(brand.iconText || "夏");
  }

  function settings() {
    const stats = A.state.stats();
    const settingsHtml =
      '<div class="view__inner">' +
        '<div class="page-head"><div>' +
          '<h1 class="page-title">Settings</h1>' +
          '<p class="page-sub">Quản lý dữ liệu cục bộ, sao lưu và phục hồi archive của bạn.</p>' +
        "</div></div>" +
        '<div class="settings">' +

          '<section class="settings__card">' +
            '<div class="settings__head">' +
              '<span class="settings__icon">' + icon("palette") + "</span>" +
              '<div><h2 class="settings__title">Giao diện</h2>' +
                '<p class="settings__desc">Màu nhấn và màu nền. Nhập mã hex bất kỳ hoặc chọn một bảng màu có sẵn — áp dụng ngay.</p></div>' +
            "</div>" +
            '<div class="swatches" id="themePresets"></div>' +
            '<div class="form-row form-row--2">' +
              '<div class="field">' +
                '<label class="field__label" for="accentHex">Màu nhấn</label>' +
                '<div class="color-input">' +
                  '<input type="color" id="accentPicker" aria-label="Chọn màu nhấn" />' +
                  '<input class="input" id="accentHex" maxlength="7" spellcheck="false" placeholder="#a87dff" />' +
                "</div>" +
                '<div class="field__error" data-error="accent"></div>' +
              "</div>" +
              '<div class="field">' +
                '<label class="field__label" for="bgHex">Màu nền</label>' +
                '<div class="color-input">' +
                  '<input type="color" id="bgPicker" aria-label="Chọn màu nền" />' +
                  '<input class="input" id="bgHex" maxlength="7" spellcheck="false" placeholder="#060409" />' +
                "</div>" +
                '<div class="field__error" data-error="bg"></div>' +
              "</div>" +
            "</div>" +
            '<div class="settings__actions">' +
              '<button type="button" class="btn btn--ghost" id="resetTheme">' + icon("clock") + "Về màu mặc định</button>" +
            "</div>" +
          "</section>" +

          '<section class="settings__card">' +
            '<div class="settings__head">' +
              '<span class="settings__icon">' + icon("type") + "</span>" +
              '<div><h2 class="settings__title">Thương hiệu</h2>' +
                '<p class="settings__desc">Tên gallery, câu tagline, dòng ký tên ở chân thanh điều hướng và icon ứng dụng.</p></div>' +
            "</div>" +
            '<div class="form-row form-row--2">' +
              '<div class="field">' +
                '<label class="field__label" for="brandNameInput">Tên gallery</label>' +
                '<input class="input" id="brandNameInput" maxlength="60" />' +
              "</div>" +
              '<div class="field">' +
                '<label class="field__label" for="brandTaglineInput">Tagline</label>' +
                '<input class="input" id="brandTaglineInput" maxlength="140" />' +
              "</div>" +
            "</div>" +
            '<div class="form-row form-row--2">' +
              '<div class="field">' +
                '<label class="field__label" for="sealLabelInput">Dòng nhỏ dưới thanh bên</label>' +
                '<input class="input" id="sealLabelInput" maxlength="60" />' +
              "</div>" +
              '<div class="field">' +
                '<label class="field__label" for="sealNameInput">Dòng tên dưới thanh bên</label>' +
                '<input class="input" id="sealNameInput" maxlength="60" />' +
              "</div>" +
            "</div>" +
            '<div class="brand-editor">' +
              '<div class="brand-editor__preview" id="iconPreview">' + iconMarkupPreview() + "</div>" +
              '<div class="brand-editor__fields">' +
                '<div class="field">' +
                  '<label class="field__label" for="iconTextInput">Icon dạng chữ</label>' +
                  '<input class="input" id="iconTextInput" maxlength="4" placeholder="夏" />' +
                  '<p class="field__hint">Một chữ hoặc emoji. Bị thay khi bạn tải ảnh lên.</p>' +
                "</div>" +
                '<div class="settings__actions">' +
                  '<button type="button" class="btn btn--soft btn--sm" id="iconUpload">' + icon("upload") + "Tải ảnh icon</button>" +
                  '<button type="button" class="btn btn--ghost btn--sm" id="iconClear">' + icon("trash") + "Bỏ ảnh"

                + "</button>" +
                "</div>" +
                '<input type="file" id="iconFile" accept="image/*" hidden />' +
              "</div>" +
            "</div>" +
          "</section>" +

          '<section class="settings__card">' +
            '<div class="settings__head">' +
              '<span class="settings__icon">' + icon("user") + "</span>" +
              '<div><h2 class="settings__title">Profile</h2>' +
                '<p class="settings__desc">Ảnh đại diện, giới thiệu và liên kết cá nhân hiển thị ở tab Profile.</p></div>' +
            "</div>" +
            '<div class="settings__actions">' +
              '<a class="btn btn--soft" href="#/profile">' + icon("user") + "Mở trang Profile</a>" +
              '<button type="button" class="btn btn--ghost" id="settingsEditProfile">' + icon("edit") + "Sửa nhanh" + "</button>" +
            "</div>" +
          "</section>" +

          '<section class="settings__card">' +
            '<div class="settings__head">' +
              '<span class="settings__icon">' + icon("database") + "</span>" +
              '<div><h2 class="settings__title">Dung lượng lưu trữ</h2>' +
                '<p class="settings__desc">Toàn bộ dữ liệu và hình ảnh nằm trong IndexedDB của trình duyệt, trên chính máy này.</p></div>' +
            "</div>" +
            '<div class="meter-list" id="storageMeters">' +
              '<div class="meter"><div class="meter__top"><span>Đang tính…</span><b></b></div><div class="bar"><div class="bar__fill" style="width:0%"></div></div></div>' +
            "</div>" +
          "</section>" +

          '<section class="settings__card">' +
            '<div class="settings__head">' +
              '<span class="settings__icon">' + icon("shield") + "</span>" +
              "<div><h2 class=\"settings__title\">Sao lưu &amp; phục hồi</h2>" +
                '<p class="settings__desc">Xuất toàn bộ archive — thông tin, poster và banner — thành một tệp JSON duy nhất. ' +
                "Tệp này có thể nhập lại trên bất kỳ máy nào.</p></div>" +
            "</div>" +
            '<div class="settings__actions">' +
              '<button type="button" class="btn btn--primary" id="exportBtn">' + icon("download") + "Xuất bản sao lưu</button>" +
              '<button type="button" class="btn btn--ghost" id="importBtn">' + icon("upload") + "Nhập / phục hồi</button>" +
            "</div>" +
            '<input type="file" id="importFile" accept="application/json,.json" hidden />' +
          "</section>" +

          '<section class="settings__card">' +
            '<div class="settings__head">' +
              '<span class="settings__icon">' + icon("film") + "</span>" +
              "<div><h2 class=\"settings__title\">Thống kê archive</h2>" +
                '<p class="settings__desc">Ảnh chụp nhanh về thư viện hiện tại.</p></div>' +
            "</div>" +
            '<dl class="kv">' +
              "<dt>Tổng số anime</dt><dd>" + U.formatNumber(stats.total) + "</dd>" +
              "<dt>Đang xem</dt><dd>" + U.formatNumber(stats.watching) + "</dd>" +
              "<dt>Hoàn thành</dt><dd>" + U.formatNumber(stats.completed) + "</dd>" +
              "<dt>Dự định xem</dt><dd>" + U.formatNumber(stats.plan) + "</dd>" +
              "<dt>Yêu thích</dt><dd>" + U.formatNumber(stats.favorites) + "</dd>" +
              "<dt>Thời lượng ước tính</dt><dd>" + U.formatNumber(stats.hoursWatched) + " giờ</dd>" +
              "<dt>Điểm trung bình</dt><dd>" + (stats.avgRating ? stats.avgRating.toFixed(1) + " / 10" : "—") + "</dd>" +
            "</dl>" +
          "</section>" +

          '<section class="settings__card">' +
            '<div class="about">' +
              '<span class="about__mark" id="aboutMark">' + iconMarkupPreview() + "</span>" +
              "<div>" +
                '<div class="about__name" id="aboutName">' + esc(A.settings.get().brand.name) + "</div>" +
                '<div class="about__tag" id="aboutTag">' + esc(A.settings.get().brand.tagline) + "</div>" +
                '<div class="about__by" id="aboutBy">' + esc(A.settings.get().brand.sealLabel + " — " + A.settings.get().brand.sealName) + "</div>" +
              "</div>" +
            "</div>" +
          "</section>" +

          '<section class="settings__card settings__card--danger">' +
            '<div class="settings__head">' +
              '<span class="settings__icon" style="background:rgba(255,107,129,.12);border-color:rgba(255,107,129,.3);color:#ff9aa9">' + icon("warning") + "</span>" +
              '<div><h2 class="settings__title">Vùng nguy hiểm</h2>' +
                '<p class="settings__desc">Xoá toàn bộ anime và hình ảnh khỏi thiết bị này. Không thể hoàn tác — hãy xuất bản sao lưu trước.</p></div>' +
            "</div>" +
            '<div class="settings__actions">' +
              '<button type="button" class="btn btn--danger" id="wipeBtn">' + icon("trash") + "Xoá toàn bộ dữ liệu</button>" +
            "</div>" +
          "</section>" +

        "</div>" +
      "</div>";

    return {
      html: settingsHtml,
      async mount(root) {
        /* ---------- theme ---------- */
        const presets = root.querySelector("#themePresets");
        const accentHex = root.querySelector("#accentHex");
        const bgHex = root.querySelector("#bgHex");
        const accentPicker = root.querySelector("#accentPicker");
        const bgPicker = root.querySelector("#bgPicker");
        const accentErr = root.querySelector('[data-error="accent"]');
        const bgErr = root.querySelector('[data-error="bg"]');

        presets.innerHTML = A.settings.PRESETS.map((preset) =>
          '<button type="button" class="swatch" data-accent="' + preset.accent + '" data-bg="' + preset.bg + '" title="' + esc(preset.label) + '">' +
            '<span class="swatch__dot" style="background:' + preset.accent + '"></span>' +
            '<span class="swatch__label">' + esc(preset.label) + "</span>" +
          "</button>"
        ).join("");

        function syncTheme() {
          const theme = A.settings.get().theme;
          if (document.activeElement !== accentHex) accentHex.value = theme.accent;
          if (document.activeElement !== bgHex) bgHex.value = theme.bg;
          accentPicker.value = theme.accent;
          bgPicker.value = theme.bg;
          presets.querySelectorAll("[data-accent]").forEach((el) => {
            el.classList.toggle("is-active", el.dataset.accent.toLowerCase() === theme.accent.toLowerCase());
          });
        }

        function applyTheme(next, errorNode, errorMessage) {
          if (errorNode) errorNode.textContent = "";
          const normalised = A.settings.normaliseHex(next.accent);
          const normalBg = A.settings.normaliseHex(next.bg);
          if (!normalised || !normalBg) {
            if (errorNode) errorNode.textContent = errorMessage || "Mã màu phải dạng #rrggbb.";
            return false;
          }
          A.settings.update({ theme: { accent: normalised, bg: normalBg, preset: "custom" } }, { silent: true });
          presets.querySelectorAll("[data-accent]").forEach((el) => {
            el.classList.toggle("is-active", el.dataset.accent.toLowerCase() === normalised);
          });
          accentPicker.value = normalised;
          bgPicker.value = normalBg;
          return true;
        }

        syncTheme();

        presets.addEventListener("click", (event) => {
          const btn = event.target.closest("[data-accent]");
          if (!btn) return;
          accentHex.value = btn.dataset.accent;
          bgHex.value = btn.dataset.bg;
          applyTheme({ accent: btn.dataset.accent, bg: btn.dataset.bg });
        });

        accentPicker.addEventListener("input", () => {
          accentHex.value = accentPicker.value;
          applyTheme({ accent: accentPicker.value, bg: A.settings.get().theme.bg }, accentErr);
        });
        bgPicker.addEventListener("input", () => {
          bgHex.value = bgPicker.value;
          applyTheme({ accent: A.settings.get().theme.accent, bg: bgPicker.value }, bgErr);
        });

        const onHex = U.debounce(() => {
          applyTheme({ accent: accentHex.value, bg: A.settings.get().theme.bg }, accentErr);
        }, 280);
        accentHex.addEventListener("input", onHex);
        bgHex.addEventListener("input", U.debounce(() => {
          applyTheme({ accent: A.settings.get().theme.accent, bg: bgHex.value }, bgErr);
        }, 280));

        root.querySelector("#resetTheme").addEventListener("click", () => {
          A.settings.update({ theme: Object.assign({}, A.settings.DEFAULTS.theme) }, { silent: true });
          syncTheme();
          A.ui.toast("Đã trả về màu mặc định.", "good");
        });

        /* ---------- brand ---------- */
        const brandInputs = {
          name: root.querySelector("#brandNameInput"),
          tagline: root.querySelector("#brandTaglineInput"),
          sealLabel: root.querySelector("#sealLabelInput"),
          sealName: root.querySelector("#sealNameInput"),
          iconText: root.querySelector("#iconTextInput"),
        };
        const iconPreview = root.querySelector("#iconPreview");
        const iconFile = root.querySelector("#iconFile");

        function syncBrand() {
          const brand = A.settings.get().brand;
          brandInputs.name.value = brand.name;
          brandInputs.tagline.value = brand.tagline;
          brandInputs.sealLabel.value = brand.sealLabel;
          brandInputs.sealName.value = brand.sealName;
          brandInputs.iconText.value = brand.iconKey ? "" : brand.iconText;
          iconPreview.innerHTML = iconMarkupPreview();
          iconPreview.classList.toggle("has-image", Boolean(brand.iconKey));
          const aboutMark = root.querySelector("#aboutMark");
          if (aboutMark) aboutMark.innerHTML = iconMarkupPreview();
        }
        syncBrand();

        function commitBrand() {
          A.settings.update({
            brand: {
              name: brandInputs.name.value.trim() || "Gallery",
              tagline: brandInputs.tagline.value,
              sealLabel: brandInputs.sealLabel.value,
              sealName: brandInputs.sealName.value,
              iconText: brandInputs.iconText.value.trim() || "夏",
            },
          }, { silent: true });
          iconPreview.innerHTML = iconMarkupPreview();
          const aboutMark = root.querySelector("#aboutMark");
          if (aboutMark) aboutMark.innerHTML = iconMarkupPreview();
          const aboutName = root.querySelector("#aboutName");
          if (aboutName) aboutName.textContent = A.settings.get().brand.name;
          const aboutTag = root.querySelector("#aboutTag");
          if (aboutTag) aboutTag.textContent = A.settings.get().brand.tagline;
          const aboutBy = root.querySelector("#aboutBy");
          if (aboutBy) {
            const b = A.settings.get().brand;
            aboutBy.textContent = b.sealLabel + " — " + b.sealName;
          }
        }

        const commitBrandDebounced = U.debounce(commitBrand, 260);
        Object.keys(brandInputs).forEach((key) => {
          brandInputs[key].addEventListener("input", commitBrandDebounced);
        });

        root.querySelector("#iconUpload").addEventListener("click", () => iconFile.click());
        root.querySelector("#iconClear").addEventListener("click", () => {
          const brand = A.settings.get().brand;
          if (brand.iconKey) {
            A.db.deleteAsset(brand.iconKey).catch(() => {});
            A.media.forget(brand.iconKey);
          }
          A.settings.update({ brand: { iconKey: null } }, { silent: true });
          syncBrand();
          A.ui.toast("Đã bỏ ảnh icon.", "good");
        });

        iconFile.addEventListener("change", async () => {
          const file = iconFile.files && iconFile.files[0];
          iconFile.value = "";
          if (!file) return;
          try {
            const previous = A.settings.get().brand.iconKey;
            const result = await A.db.importImage(file, "icon");
            A.settings.update({ brand: { iconKey: result.key, iconText: "" } }, { silent: true });
            if (previous) {
              A.db.deleteAsset(previous).catch(() => {});
              A.media.forget(previous);
            }
            syncBrand();
            A.ui.toast("Đã đổi icon ứng dụng.", "good");
          } catch (err) {
            A.ui.toast(err.message || "Không xử lý được ảnh.", "bad");
          }
        });

        root.querySelector("#settingsEditProfile").addEventListener("click", () => openProfileEditor());

        /* storage meters */
        const meters = root.querySelector("#storageMeters");
        try {
          const assets = await A.db.allAssets();
          let imageBytes = 0;
          let posters = 0;
          let banners = 0;
          assets.forEach((a) => {
            imageBytes += a.size || (a.blob && a.blob.size) || 0;
            if (a.kind === "banner") banners += 1;
            else if (a.kind === "poster") posters += 1;
          });
          const est = await A.db.estimate();
          const quota = est && est.quota ? est.quota : 0;
          const usage = est && est.usage ? est.usage : imageBytes;
          const pct = quota ? Math.min(100, (usage / quota) * 100) : 0;
          meters.innerHTML =
            '<div class="meter"><div class="meter__top"><span>Đã dùng</span><b>' + U.bytes(usage) +
              (quota ? " / " + U.bytes(quota) : "") + "</b></div>" +
              '<div class="bar"><div class="bar__fill" style="width:' + Math.max(0.6, pct).toFixed(2) + '%"></div></div></div>' +
            '<div class="meter"><div class="meter__top"><span>Hình ảnh</span><b>' + U.bytes(imageBytes) + "</b></div>" +
              '<div class="bar"><div class="bar__fill" style="width:' + (usage ? Math.max(0.6, (imageBytes / usage) * 100).toFixed(2) : 0.6) + '%"></div></div></div>' +
            '<div class="meter__top" style="margin-top:2px"><span>' + posters + " poster · " + banners + " banner · " +
              assets.length + " tệp ảnh</span><b></b></div>";
        } catch (err) {
          meters.innerHTML = '<p class="field__hint">Không đọc được thống kê dung lượng: ' + esc(err.message) + "</p>";
        }

        /* export */
        root.querySelector("#exportBtn").addEventListener("click", async (event) => {
          const btn = event.currentTarget;
          btn.disabled = true;
          const label = btn.innerHTML;
          btn.textContent = "Đang đóng gói…";
          try {
            const payload = await A.db.exportPayload(A.state.items);
            const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
            U.download(blob, "archive-backup-" + stamp + ".json");
            A.ui.toast("Đã xuất bản sao lưu (" + U.bytes(blob.size) + ").", "good");
          } catch (err) {
            A.ui.toast(err.message || "Không xuất được dữ liệu.", "bad");
          } finally {
            btn.disabled = false;
            btn.innerHTML = label;
          }
        });

        /* import */
        const importFile = root.querySelector("#importFile");
        root.querySelector("#importBtn").addEventListener("click", () => importFile.click());
        importFile.addEventListener("change", async () => {
          const file = importFile.files && importFile.files[0];
          importFile.value = "";
          if (!file) return;
          let payload;
          try {
            payload = JSON.parse(await file.text());
          } catch (_) {
            A.ui.toast("Tệp JSON không hợp lệ.", "bad");
            return;
          }
          if (!payload || payload.format !== "archive-backup" || !Array.isArray(payload.anime)) {
            A.ui.toast("Tệp này không phải bản sao lưu của Archive.", "bad");
            return;
          }
          const mode = await chooseImportMode(payload);
          if (!mode) return;
          try {
            A.ui.toast("Đang phục hồi dữ liệu…");
            const result = await A.db.importPayload(payload, mode);
            if (payload.settings) A.settings.load(payload.settings);
            A.media.reset();
            await A.state.load();
            A.settings.apply();
            A.ui.toast("Đã phục hồi " + result.anime + " anime và " + result.assets + " ảnh.", "good");
            A.app.refresh(true);
          } catch (err) {
            A.ui.toast(err.message || "Không phục hồi được dữ liệu.", "bad");
          }
        });

        /* wipe */
        root.querySelector("#wipeBtn").addEventListener("click", async () => {
          const ok = await A.ui.confirm({
            title: "Xoá toàn bộ archive?",
            messageHtml: "Toàn bộ <b>" + stats.total + "</b> anime cùng poster và banner sẽ bị xoá khỏi thiết bị này. " +
              "Hành động này không thể hoàn tác.",
            confirmLabel: "Xoá tất cả",
            danger: true,
          });
          if (!ok) return;
          try {
            await A.state.clearAll();
            A.ui.toast("Archive đã được làm trống.", "good");
            A.app.refresh(true);
          } catch (err) {
            A.ui.toast(err.message || "Không xoá được dữ liệu.", "bad");
          }
        });
      },
    };
  }

  function chooseImportMode(payload) {
    return new Promise((resolve) => {
      let answered = false;
      const dialog = A.ui.modal({
        size: "narrow",
        html:
          '<div class="modal__head"><div class="modal__titles">' +
            '<h2 class="modal__title">Phục hồi dữ liệu</h2>' +
            '<p class="modal__sub">Bản sao lưu có ' + payload.anime.length + " anime · " +
              (Array.isArray(payload.assets) ? payload.assets.length : 0) + " ảnh</p>" +
          "</div></div>" +
          '<div class="modal__body"><div class="confirm">' +
            '<p class="confirm__text">Chọn cách nhập vào archive hiện tại:</p>' +
            '<button type="button" class="btn btn--soft" data-mode="merge" style="justify-content:flex-start;height:auto;padding:12px 14px;text-align:left">' +
              '<span><b>Gộp thêm</b><br><span style="font-size:11.5px;opacity:.7">Giữ nguyên dữ liệu cũ, thêm các bộ mới vào.</span></span></button>' +
            '<button type="button" class="btn btn--danger" data-mode="replace" style="justify-content:flex-start;height:auto;padding:12px 14px;text-align:left">' +
              '<span><b>Thay thế toàn bộ</b><br><span style="font-size:11.5px;opacity:.7">Xoá sạch archive hiện tại rồi phục hồi.</span></span></button>' +
            '<div style="display:flex;justify-content:flex-end;margin-top:4px">' +
              '<button type="button" class="btn btn--ghost" data-close>Huỷ</button>' +
            "</div>" +
          "</div></div>",
        onClose: () => { if (!answered) resolve(null); },
      });
      dialog.panel.querySelectorAll("[data-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          answered = true;
          resolve(btn.dataset.mode);
          dialog.close();
        });
      });
    });
  }

  A.pages = {
    dashboard,
    collection: () => libraryPage("collection"),
    watching: () => libraryPage("watching"),
    completed: () => libraryPage("completed"),
    plan: () => libraryPage("plan"),
    favorites: () => libraryPage("favorites"),
    detail,
    series: seriesPage,
    profile,
    settings,
    routeFilter,
    dispose: clearTimers,
  };
})(window.Archive = window.Archive || {});
