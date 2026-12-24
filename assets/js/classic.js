/* Archive OS — Classic shell: rail + topbar + #view (archive-web layout) */
(function (A) {
  "use strict";

  if (document.documentElement.dataset.shell !== "classic") return;

  const U = A.util;
  const esc = U.esc;
  const icon = A.ui.icon;

  const ANIME_ROUTES = ["dashboard", "collection", "watching", "completed", "plan", "favorites", "anime", "series"];
  const NAV_COUNT_KEYS = ["all", "watching", "completed", "plan", "favorites"];

  const PAGE_TITLE = {
    dashboard: "Dashboard",
    collection: "My Collection",
    watching: "Watching",
    completed: "Completed",
    plan: "Plan to Watch",
    favorites: "Favorites",
    anime: "Hồ sơ anime",
    series: "Album",
    profile: "Profile",
    note: "Ghi chú",
    settings: "Settings",
    wallpaper: "Hình nền",
  };

  let root = null;
  let view = null;
  let searchInput = null;
  let appEl = null;
  let activeApp = null;
  let current = { route: "dashboard", arg: null };
  let booted = false;

  function $(sel, scope) { return (scope || document).querySelector(sel); }
  function $$(sel, scope) { return Array.from((scope || document).querySelectorAll(sel)); }

  /* ---------------- markup ---------------- */

  function railHtml() {
    const s = A.settings.get();
    const brand = s.brand;
    const item = (route, label, svg, countKey) =>
      '<a class="nav__item" href="#/' + route + '" data-route="' + route + '">' +
        svg +
        "<span>" + label + "</span>" +
        (countKey ? '<em class="nav__count" data-count="' + countKey + '">0</em>' : "") +
      "</a>";

    return (
      '<aside class="rail" id="rail">' +
        '<a class="brand" href="#/dashboard" aria-label="' + esc(brand.name) + ' — Dashboard">' +
          '<span class="brand__mark brand__mark--image" id="brandMark" data-brand-mark></span>' +
          '<span class="brand__text">' +
            '<span class="brand__name" id="brandName">' + esc(brand.name) + "</span>" +
            '<span class="brand__rule"></span>' +
            '<span class="brand__tag" id="brandTagline">' + esc(brand.tagline) + "</span>" +
          "</span>" +
        "</a>" +
        '<nav class="nav" id="nav" aria-label="Điều hướng chính">' +
          '<span class="nav__label">Thư viện</span>' +
          item("dashboard", "Dashboard",
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z"/></svg>') +
          item("collection", "My Collection",
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h4A1.5 1.5 0 0 1 11 5.5v13A1.5 1.5 0 0 1 9.5 20h-4A1.5 1.5 0 0 1 4 18.5v-13Zm9 0A1.5 1.5 0 0 1 14.5 4h4A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-13Z"/></svg>',
            "all") +
          item("watching", "Watching",
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 10.6 3.4 2a1 1 0 1 1-1 1.7l-4-2.4a1 1 0 0 1-.5-.9V7a1 1 0 1 1 2 0Z"/></svg>',
            "watching") +
          item("completed", "Completed",
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm4.7 7.7-5.6 5.6a1 1 0 0 1-1.4 0l-2.7-2.7a1 1 0 1 1 1.4-1.4L10.4 13l4.9-4.9a1 1 0 1 1 1.4 1.4Z"/></svg>',
            "completed") +
          item("plan", "Plan to Watch",
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3a1 1 0 0 1 1 1v1h10V4a1 1 0 1 1 2 0v1h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h1V4a1 1 0 0 1 1-1Zm14 7H4v9h16v-9Z"/></svg>',
            "plan") +
          item("favorites", "Favorites",
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.6 13a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 7 0l.4.4.4-.4a4.9 4.9 0 0 1 7 7Z"/></svg>',
            "favorites") +
          '<span class="nav__label nav__label--spaced">Archive</span>' +
          item("profile", "Profile",
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm0 11c4.4 0 8 2.2 8 5v1.2c0 .4-.3.8-.8.8H4.8a.8.8 0 0 1-.8-.8V19c0-2.8 3.6-5 8-5Z"/></svg>') +
          item("note", "Ghi chú",
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2.5h12a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2Zm1.4 4.6v2h9.2v-2H7.4Zm0 4.2v2h9.2v-2H7.4Zm0 4.2v2h6v-2h-6Z"/></svg>') +
          item("wallpaper", "Hình nền",
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5Zm2 11 4.5-5 3.4 4.2 2.2-2.6L19 17H5Z"/></svg>') +
          item("settings", "Settings",
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 2h2.8l.4 2.5 1.3.6 2-1.4 2 2-1.4 2 .6 1.3 2.5.4v2.8l-2.5.4-.6 1.3 1.4 2-2 2-2-1.4-1.3.6L13.4 22h-2.8l-.4-2.5-1.3-.6-2 1.4-2-2 1.4-2-.6-1.3L2 14.6v-2.8l2.5-.4.6-1.3-1.4-2 2-2 2 1.4 1.3-.6L10.6 2Zm1.4 6.8A3.2 3.2 0 1 0 15.2 12 3.2 3.2 0 0 0 12 8.8Z"/></svg>') +
        "</nav>" +
        '<div class="rail__foot">' +
          '<div class="rail__seal">' +
            '<span class="rail__seal-label" id="sealLabel">' + esc(brand.sealLabel) + "</span>" +
            '<span class="rail__seal-name" id="sealName">' + esc(brand.sealName) + "</span>" +
          "</div>" +
        "</div>" +
      "</aside>"
    );
  }

  function chromeHtml() {
    return (
      '<div class="backdrop" aria-hidden="true">' +
        '<div class="backdrop__glow backdrop__glow--one"></div>' +
        '<div class="backdrop__glow backdrop__glow--two"></div>' +
        '<div class="backdrop__glow backdrop__glow--three"></div>' +
        '<div class="backdrop__grain"></div>' +
        '<div class="backdrop__vignette"></div>' +
      "</div>" +
      '<div class="app" id="classicApp">' +
        railHtml() +
        '<main class="main" id="main">' +
          '<header class="topbar" id="topbar">' +
            '<button class="icon-btn topbar__menu" id="menuBtn" type="button" aria-label="Mở thanh điều hướng">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v2H3V6Zm0 5h18v2H3v-2Zm0 5h18v2H3v-2Z"/></svg>' +
            "</button>" +
            '<div class="search" id="searchWrap">' +
              '<svg class="search__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 3a7.5 7.5 0 1 0 4.6 13.4l4.2 4.2 1.4-1.4-4.2-4.2A7.5 7.5 0 0 0 10.5 3Zm0 2a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z"/></svg>' +
              '<input id="globalSearch" type="search" placeholder="Tìm trong archive…" autocomplete="off" spellcheck="false" aria-label="Tìm kiếm anime" />' +
              "<kbd>Ctrl K</kbd>" +
            "</div>" +
            '<div class="topbar__spacer"></div>' +
            '<span class="topbar__date" id="today"></span>' +
            '<button class="btn btn--primary" id="addBtn" type="button">' +
              icon("plus") +
              "<span>Thêm Anime</span>" +
            "</button>" +
          "</header>" +
          '<div class="view" id="view" tabindex="-1"></div>' +
        "</main>" +
      "</div>"
    );
  }

  /* ---------------- routes ---------------- */

  function parseHash() {
    const raw = String(location.hash || "").replace(/^#\/?/, "");
    const clean = raw.split("?")[0];
    const parts = clean.split("/").filter(Boolean);
    const route = parts[0] || "dashboard";
    return { route: route, arg: parts[1] || null };
  }

  function appFor(route) {
    if (route === "profile") return "bio";
    if (route === "settings") return "settings";
    if (route === "note") return "note";
    if (route === "wallpaper") return "wallpaper";
    if (route === "dashboard" || route === "collection" || route === "watching" ||
        route === "completed" || route === "plan" || route === "favorites" ||
        route === "anime" || route === "series") return "anime";
    return "anime";
  }

  function normalize() {
    const next = parseHash();
    if (!PAGE_TITLE[next.route]) next.route = "dashboard";
    return next;
  }

  function navigate(path) {
    if (location.hash === "#/" + path) {
      render();
      return;
    }
    location.hash = "#/" + path;
  }

  function navKey(route) {
    if (route === "anime" || route === "series") return "collection";
    return route;
  }

  function syncNav() {
    if (!root) return;
    const key = navKey(current.route);
    $$(".nav__item", root).forEach((item) => {
      item.classList.toggle("is-active", item.dataset.route === key);
    });
  }

  function updateCounts() {
    if (!root) return;
    const stats = A.state.stats();
    const map = {
      all: stats.total,
      watching: stats.watching,
      completed: stats.completed,
      plan: stats.plan,
      favorites: stats.favorites,
    };
    NAV_COUNT_KEYS.forEach((key) => {
      const node = $('[data-count="' + key + '"]', root);
      if (node) node.textContent = String(map[key] == null ? 0 : map[key]);
    });
  }

  function updateTitle() {
    const brand = A.settings.get().brand;
    document.title = (PAGE_TITLE[current.route] || "Archive") + " · " + brand.name;
  }

  /* ---------------- app lifecycle ---------------- */

  function unmountActive() {
    if (activeApp === "anime" && A.animeApp) A.animeApp.unmount();
    else if (activeApp === "bio" && A.bioApp) A.bioApp.unmount();
    else if (activeApp === "settings" && A.settingsApp) A.settingsApp.unmount();
    else if (activeApp === "note" && A.noteApp) A.noteApp.unmount();
    else if (activeApp === "wallpaper" && A.wallpaperApp) A.wallpaperApp.unmount();
  }

  function mountApp(app) {
    view.className = "view";
    view.innerHTML = "";
    view.scrollTop = 0;
    if (app === "anime") {
      A.animeApp.mount(view, { chrome: false });
    } else if (app === "bio") {
      A.bioApp.mount(view);
    } else if (app === "settings") {
      A.settingsApp.mount(view);
    } else if (app === "note") {
      view.classList.add("view--note");
      A.noteApp.mount(view);
    } else if (app === "wallpaper") {
      A.wallpaperApp.mount(view);
    }
  }

  function render() {
    if (!booted) return;
    const next = normalize();
    const app = appFor(next.route);
    current = next;
    if (app !== activeApp) {
      unmountActive();
      activeApp = app;
      mountApp(app);
    } else if (app === "anime" && A.animeApp) {
      A.animeApp.render();
    } else if (app === "bio" && A.bioApp) {
      A.bioApp.mount(view);
    } else if (app === "settings" && A.settingsApp) {
      A.settingsApp.mount(view);
    } else if (app === "note" && A.noteApp) {
      A.noteApp.reload();
    } else if (app === "wallpaper" && A.wallpaperApp) {
      A.wallpaperApp.reload();
    }
    syncNav();
    updateCounts();
    updateTitle();
    if (appEl) appEl.classList.remove("rail-open");
    if (searchInput && searchInput.value !== A.state.ui.search) searchInput.value = A.state.ui.search;
  }

  /* ---------------- wiring ---------------- */

  function openNewAnime() {
    if (activeApp !== "anime") {
      location.hash = "#/collection";
      render();
    }
    if (A.animeApp) A.animeApp.openEditor(null);
  }

  function wire() {
    searchInput = $("#globalSearch", root);
    view = $("#view", root);
    appEl = $("#classicApp", root);

    const today = $("#today", root);
    if (today) today.textContent = U.formatDateLong(new Date().toISOString());

    const addBtn = $("#addBtn", root);
    if (addBtn) addBtn.addEventListener("click", openNewAnime);

    const menuBtn = $("#menuBtn", root);
    if (menuBtn) menuBtn.addEventListener("click", () => appEl.classList.toggle("rail-open"));

    const onSearch = U.debounce(() => {
      const value = searchInput.value;
      A.state.ui.search = value;
      if (value.trim()) {
        if (current.route !== "collection") {
          A.state.ui.status = "all";
          location.hash = "#/collection";
          render();
          return;
        }
        if (activeApp === "anime" && A.animeApp) A.animeApp.render(false);
        return;
      }
      if (activeApp === "anime" && A.animeApp) A.animeApp.render(false);
    }, 170);
    if (searchInput) {
      searchInput.addEventListener("input", onSearch);
      searchInput.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          searchInput.value = "";
          A.state.ui.search = "";
          if (activeApp === "anime" && A.animeApp) A.animeApp.render(false);
          searchInput.blur();
        }
      });
    }

    root.addEventListener("click", (event) => {
      const navItem = event.target.closest(".nav__item");
      if (navItem) {
        appEl.classList.remove("rail-open");
        return;
      }
      if (event.target.closest(".brand")) appEl.classList.remove("rail-open");
    });

    document.addEventListener("keydown", (event) => {
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (searchInput) { searchInput.focus(); searchInput.select(); }
        return;
      }
      if (mod && event.key.toLowerCase() === "n" && !event.shiftKey) {
        event.preventDefault();
        if (!document.querySelector(".modal")) openNewAnime();
        return;
      }
      if (event.key === "Escape" && appEl) appEl.classList.remove("rail-open");
    });

    window.addEventListener("hashchange", render);
  }

  /* ---------------- shell adapter ---------------- */

  function openApp(app) {
    if (app === "bio") navigate("profile");
    else if (app === "settings") navigate("settings");
    else if (app === "note") navigate("note");
    else if (app === "wallpaper") navigate("wallpaper");
    else if (app === "anime" && activeApp !== "anime") navigate("collection");
  }

  function setTitle(text) {
    const brand = A.settings.get().brand;
    document.title = brand && brand.name ? text + " · " + brand.name : text;
  }

  function refresh() {
    render();
  }

  function refreshAll() {
    updateCounts();
    if (activeApp === "anime" && A.animeApp) A.animeApp.refresh(true);
    else if (activeApp === "bio" && A.bioApp) A.bioApp.mount(view);
    else if (activeApp === "settings" && A.settingsApp) A.settingsApp.mount(view);
    else if (activeApp === "note" && A.noteApp) A.noteApp.reload();
  }

  A.shell = {
    openApp: openApp,
    setTitle: setTitle,
    refresh: refresh,
    refreshAll: refreshAll,
    currentApp: () => activeApp,
    restoreWindow: function () {},
  };

  /* ---------------- boot ---------------- */

  async function boot() {
    root = document.getElementById("classicRoot");
    if (!root) return;
    A.settings.apply();
    A.boot.themeApplied();
    A.boot.libraryOpening();
    root.innerHTML = chromeHtml();
    wire();

    A.settings.subscribe(() => {
      const s = A.settings.get();
      const name = $("#brandName", root);
      if (name) name.textContent = s.brand.name;
      const tag = $("#brandTagline", root);
      if (tag) tag.textContent = s.brand.tagline;
    });

    A.bus.subscribe(() => updateCounts());

    try {
      await A.state.load();
    } catch (err) {
      console.error(err);
      A.ui.toast(err.message || "Không đọc được kho dữ liệu.", "bad");
    }

    /* Blobs resolve only after preload — re-apply so uploaded icon/wallpaper survive reload. */
    A.settings.applyBrand(A.settings.get().brand);
    A.settings.applyAppearance(A.settings.get().appearance);
    booted = true;
    current = normalize();
    render();
    A.boot.finish();
  }

  A.classicShell = { render, navigate };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window.Archive = window.Archive || {});
