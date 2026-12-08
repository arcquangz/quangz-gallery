/* Archive — shell, router and global wiring */
(function (A) {
  "use strict";

  const U = A.util;
  const esc = U.esc;
  const icon = A.ui.icon;

  const view = document.getElementById("view");
  const app = document.getElementById("app");
  const nav = document.getElementById("nav");
  const searchInput = document.getElementById("globalSearch");

  const ROUTES = {
    dashboard: () => A.pages.dashboard(),
    collection: () => A.pages.collection(),
    watching: () => A.pages.watching(),
    completed: () => A.pages.completed(),
    plan: () => A.pages.plan(),
    favorites: () => A.pages.favorites(),
    profile: () => A.pages.profile(),
    settings: () => A.pages.settings(),
    anime: (id) => A.pages.detail(id),
    series: (key) => A.pages.series(key),
  };

  let current = { route: "dashboard", arg: null };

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

  function navActive(route) {
    const key = route === "anime" || route === "series" ? "collection" : route;
    nav.querySelectorAll(".nav__item").forEach((item) => {
      item.classList.toggle("is-active", item.dataset.route === key);
    });
  }

  function updateCounts() {
    const stats = A.state.stats();
    const map = { all: stats.total, watching: stats.watching, completed: stats.completed, plan: stats.plan, favorites: stats.favorites };
    Object.keys(map).forEach((key) => {
      const node = nav.querySelector('[data-count="' + key + '"]');
      if (node) node.textContent = String(map[key]);
    });
  }

  /* The view owns the only scroll surface, so replacing innerHTML always snaps
     back to the top. In-place updates (favorite, progress) must put the reader
     back where they were and hand focus back to the control they just used. */
  function maxScroll() {
    return Math.max(0, view.scrollHeight - view.clientHeight);
  }

  /* `.view` has scroll-behavior: smooth; restoration must be a snap, not a
     visible slide from the top back down to where the reader was. */
  function setScroll(top) {
    const previous = view.style.scrollBehavior;
    view.style.scrollBehavior = "auto";
    view.scrollTop = top;
    view.style.scrollBehavior = previous;
  }

  function render(keepScroll) {
    const next = parseHash();
    const changed = next.route !== current.route || next.arg !== current.arg;
    const previousRoute = current.route;
    const previousScroll = view.scrollTop;
    const activeEl = document.activeElement;
    const focusKey = !changed && activeEl && view.contains(activeEl) && activeEl.dataset &&
      activeEl.dataset.action
      ? { action: activeEl.dataset.action, id: activeEl.dataset.id || "" }
      : null;
    current = next;
    A.pages.dispose();

    if (previousRoute !== next.route && typeof A.pages.routeFilter === "function") {
      const preset = A.pages.routeFilter(next.route);
      if (preset) A.state.ui.status = preset;
    }

    let page;
    try {
      page = ROUTES[current.route](current.arg);
    } catch (err) {
      console.error(err);
      page = {
        html: '<div class="view__inner">' + A.ui.emptyState({
          title: "Có lỗi khi mở trang",
          text: err.message || "Không rõ nguyên nhân.",
        }) + "</div>",
        mount() {},
      };
    }

    view.innerHTML = page.html;
    if (typeof page.mount === "function") {
      try { page.mount(view); } catch (err) { console.error(err); }
    }
    navActive(current.route);
    updateCounts();

    if (changed || keepScroll === false) setScroll(0);
    else setScroll(Math.min(previousScroll, maxScroll()));

    if (focusKey && !changed && keepScroll !== false) {
      const restored = view.querySelector(
        '[data-action="' + focusKey.action + '"]' +
        (focusKey.id ? '[data-id="' + focusKey.id + '"]' : "")
      );
      if (restored) {
        // card controls are revealed by :focus-within / :hover, so the parent
        // card has to take focus before the freshly rendered button exists
        const card = restored.closest(".card");
        if (card) card.focus({ preventScroll: true });
        if (restored.getClientRects().length) restored.focus({ preventScroll: true });
      }
    }

    app.classList.remove("rail-open");
    document.title = pageTitle(current.route) + " · " + A.settings.get().brand.name;
  }

  function pageTitle(route) {
    return {
      dashboard: "Dashboard", collection: "My Collection", watching: "Watching",
      completed: "Completed", plan: "Plan to Watch", favorites: "Favorites",
      profile: "Profile", settings: "Settings", anime: "Hồ sơ anime", series: "Album",
    }[route] || "Archive";
  }

  function setUi(patch) {
    Object.assign(A.state.ui, patch);
    if (Object.prototype.hasOwnProperty.call(patch, "search") && searchInput && searchInput.value !== A.state.ui.search) {
      searchInput.value = A.state.ui.search;
    }
    render(true);
  }

  function refresh(reset) {
    render(!reset);
  }

  function openEditor(anime, prefill) {
    A.editor.open(anime || null, {
      prefill: prefill || null,
      onSaved: (kind, record) => {
        refresh();
        if (kind === "create" && record) {
          setTimeout(() => navigate("anime/" + record.id), 120);
        }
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
    const before = anime.status;
    const record = await A.state.setProgress(id, Number(value));
    if (!record) return;
    if (record.status === "completed" && before !== "completed") {
      A.ui.toast('Đã hoàn thành "' + record.title + '".', "good");
    }
    refresh();
  }

  /* ---------------- global events ---------------- */

  function wireShell() {
    document.getElementById("addBtn").addEventListener("click", () => openEditor(null));
    document.getElementById("menuBtn").addEventListener("click", () => app.classList.toggle("rail-open"));

    document.getElementById("today").textContent = U.formatDateLong(new Date().toISOString());

    const onSearch = U.debounce(() => {
      const value = searchInput.value;
      A.state.ui.search = value;
      if (value.trim() && ["dashboard", "settings"].indexOf(current.route) !== -1) {
        A.state.ui.status = "all";
        navigate("collection");
        return;
      }
      render(false);
    }, 170);
    searchInput.addEventListener("input", onSearch);

    document.addEventListener("keydown", (event) => {
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.focus();
        searchInput.select();
        return;
      }
      if (mod && event.key.toLowerCase() === "n" && !event.shiftKey) {
        event.preventDefault();
        if (!document.querySelector(".modal")) openEditor(null);
        return;
      }
      if (event.key === "Escape") {
        app.classList.remove("rail-open");
      }
    });

    document.addEventListener("click", (event) => {
      const actionEl = event.target.closest("[data-action]");
      if (actionEl) {
        const action = actionEl.dataset.action;
        const id = Number(actionEl.dataset.id);
        const anime = id ? A.state.byId(id) : null;

        switch (action) {
          case "add":
            event.preventDefault();
            openEditor(null);
            return;
          case "edit":
            event.preventDefault();
            if (anime) openEditor(anime);
            return;
          case "delete":
            event.preventDefault();
            if (anime) removeAnime(anime);
            return;
          case "fav":
            event.preventDefault();
            event.stopPropagation();
            if (anime) {
              A.state.toggleFavorite(anime.id).then((record) => {
                A.ui.toast(record.isFavorite ? "Đã thêm vào yêu thích." : "Đã bỏ khỏi yêu thích.", "good");
                refresh();
              });
            }
            return;
          case "open":
            event.preventDefault();
            if (id) navigate("anime/" + id);
            return;
          case "add-part":
            event.preventDefault();
            openEditor(null, {
              seriesTitle: actionEl.dataset.seriesName || "",
              partNumber: Number(actionEl.dataset.nextPart) || 1,
            });
            return;
          case "progress-inc":
          case "progress-dec":
            event.preventDefault();
            event.stopPropagation();
            if (anime) {
              const delta = action === "progress-inc" ? 1 : -1;
              setProgress(anime.id, (Number(anime.currentEpisode) || 0) + delta);
            }
            return;
          case "progress-set": {
            event.preventDefault();
            const input = document.getElementById("progressInput");
            if (anime && input) setProgress(anime.id, input.value);
            return;
          }
          case "complete":
            event.preventDefault();
            if (anime) {
              A.state.setStatus(anime.id, "completed").then(() => {
                A.ui.toast("Đã đánh dấu hoàn thành.", "good");
                refresh();
              });
            }
            return;
          case "reopen":
            event.preventDefault();
            if (anime) {
              A.state.setProgress(anime.id, 0).then(() => {
                A.ui.toast("Đã đưa về trạng thái đang xem.", "good");
                refresh();
              });
            }
            return;
          case "reset-filters":
            event.preventDefault();
            setUi({ status: "all", genre: "all", search: "" });
            return;
          default:
            return;
        }
      }

      const card = event.target.closest("[data-anime]");
      if (card && !event.target.closest("[data-stop]")) {
        if (card.dataset.series) navigate("series/" + encodeURIComponent(card.dataset.series));
        else navigate("anime/" + card.dataset.anime);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const card = event.target.closest("[data-anime]");
      if (card && event.target === card) {
        event.preventDefault();
        if (card.dataset.series) navigate("series/" + encodeURIComponent(card.dataset.series));
        else navigate("anime/" + card.dataset.anime);
      }
    });

    window.addEventListener("hashchange", () => render());

    A.bus.subscribe(() => updateCounts());
  }

  async function boot() {
    view.innerHTML =
      '<div class="boot"><div><div class="boot__mark">夏</div>' +
      "<div style=\"margin-top:16px\">Đang mở archive…</div></div></div>";

    try {
      await A.state.load();
    } catch (err) {
      console.error(err);
      view.innerHTML = '<div class="view__inner">' + A.ui.emptyState({
        title: "Không mở được archive",
        text: "IndexedDB không khả dụng trong ngữ cảnh này. " + (err.message || "") +
          " Hãy mở tệp index.html bằng Chrome hoặc Edge, và tránh chế độ ẩn danh.",
      }) + "</div>";
      return;
    }

    wireShell();
    A.settings.apply();
    render(true);

    document.body.classList.add("is-ready");
    setTimeout(() => {
      if (!A.state.items.length) return;
      const featured = A.state.featured(1)[0];
      if (featured) console.info("Archive ready · " + A.state.items.length + " anime · featured: " + featured.title);
    }, 200);
  }

  A.app = { render, refresh, setUi, setProgress, openEditor, navigate, boot };
  A.app.navigate = navigate;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  // exposed icon for inline usage in other modules if needed
  A.icon = icon;
})(window.Archive = window.Archive || {});
