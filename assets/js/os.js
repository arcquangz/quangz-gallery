/* Archive OS — macOS shell: menubar, window, dock, app switcher, boot */
(function (A) {
  "use strict";

  /* Classic shell owns the DOM and routes; the macOS shell stays dormant. */
  if (document.documentElement.dataset.shell === "classic") return;

  const U = A.util;
  const icon = A.ui.icon;

  const APP_LIST = ["anime", "bio", "settings", "note", "wallpaper"];
  const APP_LABEL = {
    anime: "AnimeVietSub",
    bio: "Bio",
    settings: "Settings",
    note: "Note",
    wallpaper: "Wallpaper",
  };

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  let activeApp = null;
  const mountedOnce = { anime: false, bio: false, settings: false, note: false, wallpaper: false };

  function pane(app) { return document.getElementById("pane-" + app); }

  /* ---------------- app lifecycle ---------------- */

  function toolsHtml(app) {
    if (app === "anime" && A.animeApp) return A.animeApp.titlebarHtml();
    if (app === "bio" && A.bioApp) return A.bioApp.toolsHtml();
    if (app === "note" && A.noteApp) return A.noteApp.toolsHtml();
    if (app === "wallpaper" && A.wallpaperApp) return A.wallpaperApp.toolsHtml();
    if (app === "settings") return '<span class="tb-title-note">' + icon("gear") + "Giao diện &amp; dữ liệu</span>";
    return "";
  }

  function wireTools(app, tools) {
    if (app === "anime" && A.animeApp) A.animeApp.wireTitlebar(tools);
    else if (app === "bio" && A.bioApp) A.bioApp.wireTools(tools);
    else if (app === "note" && A.noteApp) A.noteApp.wireTools(tools);
  }

  function mountApp(app) {
    const el = pane(app);
    if (!el) return;
    if (app === "anime") {
      A.animeApp.mount(el);
      mountedOnce.anime = true;
    } else if (app === "bio") {
      A.bioApp.mount(el);
      mountedOnce.bio = true;
    } else if (app === "settings") {
      A.settingsApp.mount(el);
      mountedOnce.settings = true;
    } else if (app === "note") {
      A.noteApp.mount(el);
      mountedOnce.note = true;
    } else if (app === "wallpaper") {
      A.wallpaperApp.mount(el);
      mountedOnce.wallpaper = true;
    }
  }

  function unmountApp(app) {
    const el = pane(app);
    if (!el) return;
    if (app === "anime" && A.animeApp) A.animeApp.unmount();
    else if (app === "bio" && A.bioApp) A.bioApp.unmount();
    else if (app === "settings" && A.settingsApp) A.settingsApp.unmount();
    else if (app === "note" && A.noteApp) A.noteApp.unmount();
    else if (app === "wallpaper" && A.wallpaperApp) A.wallpaperApp.unmount();
  }

  function openApp(app) {
    if (APP_LIST.indexOf(app) === -1) return;
    restoreWindow();

    if (activeApp === app) {
      bounceDock(app);
      refresh();
      return;
    }
    if (activeApp) {
      unmountApp(activeApp);
      const prevPane = pane(activeApp);
      if (prevPane) prevPane.hidden = true;
    }
    activeApp = app;
    const el = pane(app);
    el.hidden = false;

    const tools = document.getElementById("tbTools");
    tools.innerHTML = toolsHtml(app);
    wireTools(app, tools);

    mountApp(app);
    if (app === "settings" || app === "note") {
      // apps without a titlebar search keep the plain title
    }
    setTitle(APP_LABEL[app] || app);
    syncDock();
  }

  function syncDock() {
    $$("#dock [data-app]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.app === activeApp);
    });
  }

  function bounceDock(app) {
    const btn = $('#dock [data-app="' + app + '"]');
    if (!btn) return;
    btn.classList.remove("is-bouncing");
    void btn.offsetWidth;
    btn.classList.add("is-bouncing");
    setTimeout(() => btn.classList.remove("is-bouncing"), 640);
  }

  function setTitle(text) {
    const node = document.getElementById("winTitle");
    if (node) node.textContent = text;
    const brand = A.settings && A.settings.get() ? A.settings.get().brand.name : "";
    document.title = brand ? text + " · " + brand : text;
  }

  function refresh() {
    if (!activeApp) return;
    if (activeApp === "anime") A.animeApp.refresh(true);
    else if (activeApp === "bio") A.bioApp.mount(pane("bio"));
    else if (activeApp === "settings") A.settingsApp.mount(pane("settings"));
    else if (activeApp === "note") A.noteApp.reload();
    else if (activeApp === "wallpaper") A.wallpaperApp.reload();
  }

  function refreshAll() {
    if (mountedOnce.anime) {
      if (activeApp === "anime") A.animeApp.refresh(true);
      else { A.animeApp.updateSideFoot(); }
    }
    if (activeApp === "bio") A.bioApp.mount(pane("bio"));
    else if (activeApp === "settings") A.settingsApp.mount(pane("settings"));
    else if (activeApp === "note") A.noteApp.reload();
    else if (activeApp === "wallpaper") A.wallpaperApp.reload();
    if (activeApp === "anime") {
      const tools = document.getElementById("tbTools");
      tools.innerHTML = toolsHtml("anime");
      wireTools("anime", tools);
    }
  }

  /* ---------------- window chrome ---------------- */

  const win = $("#win");
  win.classList.add("is-max");

  function restoreWindow() {
    win.classList.remove("is-closed", "is-min");
  }

  $$("[data-win]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.win;
      if (action === "close") {
        win.classList.add("is-closed");
        A.ui.toast("Đã đóng cửa sổ — bấm một app trong Dock để mở lại.");
      } else if (action === "min") {
        win.classList.add("is-min");
      } else {
        win.classList.toggle("is-max");
      }
    });
  });

  const titlebar = $("#titlebar");
  let drag = null;

  titlebar.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    if (event.target.closest("button, input, select, .segmented, .search, .tool-btn, .tb-btn, a")) return;
    if (win.classList.contains("is-max")) return;
    const style = getComputedStyle(win);
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dx: parseFloat(style.getPropertyValue("--dx")) || 0,
      dy: parseFloat(style.getPropertyValue("--dy")) || 0,
    };
    titlebar.setPointerCapture(event.pointerId);
    win.classList.add("is-dragging");
  });

  titlebar.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const nextX = drag.dx + (event.clientX - drag.x);
    const nextY = drag.dy + (event.clientY - drag.y);
    const maxX = Math.max(0, (window.innerWidth - win.offsetWidth) / 2 + 40);
    const maxY = Math.max(0, (window.innerHeight - win.offsetHeight) / 2 + 40);
    win.style.setProperty("--dx", U.clamp(nextX, -maxX, maxX) + "px");
    win.style.setProperty("--dy", U.clamp(nextY, -maxY, maxY) + "px");
  });

  function endDrag(event) {
    if (!drag) return;
    if (event && event.pointerId !== undefined && event.pointerId !== drag.id) return;
    drag = null;
    win.classList.remove("is-dragging");
  }
  titlebar.addEventListener("pointerup", endDrag);
  titlebar.addEventListener("pointercancel", endDrag);
  titlebar.addEventListener("lostpointercapture", endDrag);

  titlebar.addEventListener("dblclick", (event) => {
    if (event.target.closest("button, input, select, .segmented, .search, .tb-btn")) return;
    win.classList.toggle("is-max");
  });

  /* ---------------- menu bar ---------------- */

  let openMenu = null;

  function closeMenus() {
    if (!openMenu) return;
    openMenu.hidden = true;
    const trigger = $('.mb[data-menu="' + openMenu.dataset.for + '"]');
    if (trigger) trigger.setAttribute("aria-expanded", "false");
    openMenu = null;
  }

  $$(".mb[data-menu]").forEach((btn) => {
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      const name = btn.dataset.menu;
      const menu = $('.menu[data-for="' + name + '"]');
      if (!menu) return;
      const wasOpen = !menu.hidden;
      closeMenus();
      if (wasOpen) return;
      menu.style.left = Math.min(btn.offsetLeft, window.innerWidth - 240) + "px";
      menu.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      openMenu = menu;
    });
  });

  document.addEventListener("click", closeMenus);

  $$(".menu__item").forEach((item) => {
    item.addEventListener("click", () => {
      const cmd = item.dataset.cmd;
      const arg = item.dataset.arg || "";
      closeMenus();
      if (cmd === "open-app") openApp(arg);
      else if (cmd === "new") openApp("anime");
      else if (cmd === "close") { win.classList.add("is-closed"); A.ui.toast("Đã đóng cửa sổ."); }
      else if (cmd === "theme") toggleMode();
      else if (cmd === "shell") {
        A.settings.setAppearance({ shell: "classic" });
        location.reload();
      }
      else if (cmd === "about") showAbout();
      else if (cmd === "shortcuts") A.ui.toast("⌘K tìm kiếm · ⌘N thêm anime · ⌘1–⌘4 đổi app · ⌘W đóng cửa sổ.");
    });
  });

  function showAbout() {
    const brand = A.settings.get().brand;
    A.ui.modal({
      size: "narrow",
      html:
        '<div class="msheet__head"><div class="msheet__titles">' +
          '<h2 class="msheet__title">' + U.esc(brand.name) + "</h2>" +
          '<p class="msheet__sub">' + U.esc(brand.tagline) + "</p>" +
        "</div>" +
        '<button type="button" class="icon-btn msheet__close" data-close aria-label="Đóng">' + icon("close") + "</button></div>" +
        '<div class="msheet__body"><div class="about">' +
          '<span class="about__mark">' + A.settings.iconMarkup(brand) + "</span>" +
          "<div>" +
            '<div class="about__name">' + U.esc(brand.sealLabel) + "</div>" +
            '<div class="about__tag">' + U.esc(brand.sealName) + "</div>" +
            '<div class="about__by">Archive OS · dữ liệu lưu trên máy này</div>' +
          "</div>" +
        "</div></div>" +
        '<div class="msheet__foot"><span class="spacer"></span><button type="button" class="btn btn--primary" data-close>Đóng</button></div>',
    });
  }

  /* ---------------- theme ---------------- */

  function toggleMode() {
    const next = A.settings.toggleMode();
    A.ui.toast(next === "dark" ? "Giao diện tối." : "Giao diện sáng.", "good");
    refresh();
  }

  $("#themeBtn").addEventListener("click", toggleMode);

  /* ---------------- dock ---------------- */

  $$("#dock [data-app]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const app = btn.dataset.app;
      if (activeApp === app) { restoreWindow(); bounceDock(app); }
      else openApp(app);
    });
  });

  /* ---------------- clock ---------------- */

  function tickClock() {
    const now = new Date();
    const day = new Intl.DateTimeFormat("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit" }).format(now);
    const time = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" }).format(now);
    $("#clock").textContent = day + "  " + time;
  }
  tickClock();
  setInterval(tickClock, 20000);

  /* ---------------- keyboard ---------------- */

  document.addEventListener("keydown", (event) => {
    const meta = event.metaKey || event.ctrlKey;
    if (event.key === "Escape") {
      closeMenus();
      return;
    }
    if (!meta) return;
    const key = event.key.toLowerCase();
    if (key === "k") {
      event.preventDefault();
      openApp("anime");
      if (A.animeApp) A.animeApp.focusSearch();
    } else if (key === "n") {
      event.preventDefault();
      openApp("anime");
      if (A.animeApp) A.animeApp.openEditor(null);
    } else if (key === "w") {
      event.preventDefault();
      win.classList.add("is-closed");
    } else if (key === "1") { event.preventDefault(); openApp("anime"); }
    else if (key === "2") { event.preventDefault(); openApp("bio"); }
    else if (key === "3") { event.preventDefault(); openApp("settings"); }
    else if (key === "4") { event.preventDefault(); openApp("note"); }
    else if (key === "5") { event.preventDefault(); openApp("wallpaper"); }
  });

  /* ---------------- boot ---------------- */

  async function boot() {
    A.settings.apply();
    A.boot.themeApplied();
    A.boot.libraryOpening();
    A.settings.subscribe(() => {
      if (A.animeApp && mountedOnce.anime) A.animeApp.updateSideFoot();
    });
    try {
      await A.state.load();
    } catch (err) {
      console.error(err);
      A.ui.toast(err.message || "Không đọc được kho dữ liệu.", "bad");
    }
    /* Blobs resolve only after preload — re-apply so uploaded icon/wallpaper survive reload. */
    A.settings.applyBrand(A.settings.get().brand);
    A.settings.applyAppearance(A.settings.get().appearance);
    openApp("anime");
    A.boot.finish();
  }

  window.addEventListener("hashchange", () => {
    if (activeApp === "anime" && A.animeApp) A.animeApp.render();
  });

  A.shell = {
    openApp,
    setTitle,
    refresh,
    refreshAll,
    currentApp: () => activeApp,
    restoreWindow,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window.Archive = window.Archive || {});
