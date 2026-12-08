/* Archive — shared UI primitives */
(function (A) {
  "use strict";

  const U = A.util;
  const esc = U.esc;

  /* ---------------- icons ---------------- */

  const paths = {
    star: '<path d="m12 3.6 2.5 5.3 5.8.8-4.2 4.1 1 5.8-5.1-2.8-5.1 2.8 1-5.8L3.7 9.7l5.8-.8Z"/>',
    heart: '<path d="M12 20.3 4.6 13a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 7 0l.4.4.4-.4a4.9 4.9 0 0 1 7 7Z"/>',
    plus: '<path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z"/>',
    minus: '<path d="M5 11h14v2H5z"/>',
    check: '<path d="M9.6 17.2 4.4 12l1.4-1.4 3.8 3.8 8.6-8.6L19.6 7Z"/>',
    edit: '<path d="M4 17.3V20h2.7L17 9.7l-2.7-2.7L4 17.3ZM19.7 7.1a1 1 0 0 0 0-1.4l-1.4-1.4a1 1 0 0 0-1.4 0l-1.2 1.2 2.8 2.8Z"/>',
    trash: '<path d="M9 3h6l1 2h5v2H3V5h5l1-2Zm-4 6h14l-1 12.1a1.9 1.9 0 0 1-1.9 1.9H6.9A1.9 1.9 0 0 1 5 21.1L4 9Zm5 3v8h2v-8H9Zm4 0v8h2v-8h-2Z"/>',
    clock: '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 10.6 3.4 2a1 1 0 1 1-1 1.7l-4-2.4a1 1 0 0 1-.5-.9V7a1 1 0 1 1 2 0Z"/>',
    play: '<path d="M8 5.1v13.8L19 12Z"/>',
    image: '<path d="M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm1 13h14l-4.5-6-3.2 4-2.1-2.6L5 17Zm2.5-6.5a2 2 0 1 0 2-2 2 2 0 0 0-2 2Z"/>',
    upload: '<path d="M12 3 6.5 8.5 8 10l3-3v9h2V7l3 3 1.5-1.5ZM5 19h14v-2H5Z"/>',
    close: '<path d="m18.3 5.7-1.4-1.4-4.9 4.9-4.9-4.9-1.4 1.4 4.9 4.9-4.9 4.9 1.4 1.4 4.9-4.9 4.9 4.9 1.4-1.4-4.9-4.9Z"/>',
    grid: '<path d="M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z"/>',
    list: '<path d="M4 6h16v2H4V6Zm0 5h16v2H4v-2Zm0 5h16v2H4v-2Z"/>',
    search: '<path d="M10.5 3a7.5 7.5 0 1 0 4.6 13.4l4.2 4.2 1.4-1.4-4.2-4.2A7.5 7.5 0 0 0 10.5 3Zm0 2a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z"/>',
    chevron: '<path d="M9 6l6 6-6 6-1.4-1.4L12.2 12 7.6 7.4Z"/>',
    arrowLeft: '<path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20Z"/>',
    download: '<path d="M12 3v10.2l3.3-3.3 1.4 1.4L12 17l-4.7-5.7 1.4-1.4L12 13.2V3ZM5 19h14v2H5Z"/>',
    database: '<path d="M12 2c-4.4 0-8 1.6-8 3.5S7.6 9 12 9s8-1.6 8-3.5S16.4 2 12 2ZM4 8.1v4.4C4 14.4 7.6 16 12 16s8-1.6 8-3.5V8.1a11.6 11.6 0 0 1-8 2.4 11.6 11.6 0 0 1-8-2.4Zm0 7v4.4C4 21.4 7.6 23 12 23s8-1.6 8-3.5v-4.4a11.6 11.6 0 0 1-8 2.4 11.6 11.6 0 0 1-8-2.4Z"/>',
    sparkle: '<path d="m12 2 2 5.6L19.6 10l-5.6 2.4L12 18l-2-5.6L4.4 10 10 7.6Z"/>',
    film: '<path d="M3 4h18v16H3V4Zm2 2v2h3V6H5Zm5 0v2h3V6h-3Zm5 0v2h3V6h-3Zm5 0v2h1V6h-1ZM5 10v2h3v-2H5Zm5 0v2h3v-2h-3Zm5 0v2h3v-2h-3Zm5 0v2h1v-2h-1ZM5 14v2h3v-2H5Zm5 0v2h3v-2h-3Zm5 0v2h3v-2h-3Zm5 0v2h1v-2h-1ZM5 18v0h3v-0H5Z" opacity=".9"/>',
    folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    shield: '<path d="M12 2 4 5v6.5c0 5 3.4 9.1 8 10.5 4.6-1.4 8-5.5 8-10.5V5Z"/>',
    warning: '<path d="M12 2 1 21h22L12 2Zm1 13h-2v-5h2v5Zm0 4h-2v-2h2v2Z"/>',
    calendar: '<path d="M6 3a1 1 0 0 1 1 1v1h10V4a1 1 0 1 1 2 0v1h1a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h1V4a1 1 0 0 1 1-1Zm14 7H4v9h16v-9Z"/>',
    link: '<path d="M10.6 13.4a1 1 0 0 1 0-1.4l3-3a3 3 0 1 1 4.2 4.2l-2 2a3 3 0 0 1-4.2 0 1 1 0 0 1 1.4-1.4 1 1 0 0 0 1.4 0l2-2a1 1 0 0 0-1.4-1.4l-3 3a1 1 0 0 1-1.4 0Zm2.8-2.8a1 1 0 0 1 0 1.4l-3 3a3 3 0 1 1-4.2-4.2l2-2a3 3 0 0 1 4.2 0 1 1 0 0 1-1.4 1.4 1 1 0 0 0-1.4 0l-2 2a1 1 0 0 0 1.4 1.4l3-3a1 1 0 0 1 1.4 0Z"/>',
    user: '<path d="M12 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm0 11c4.4 0 8 2.2 8 5v1.2c0 .4-.3.8-.8.8H4.8a.8.8 0 0 1-.8-.8V19c0-2.8 3.6-5 8-5Z"/>',
    palette: '<path d="M12 2a10 10 0 0 0 0 20c1.4 0 2-1 2-2a2 2 0 0 1 2-2h1.5A4.5 4.5 0 0 0 22 13.5C22 7 17.5 2 12 2Zm-5 9a1.6 1.6 0 1 1 1.6-1.6A1.6 1.6 0 0 1 7 11Zm3-4a1.6 1.6 0 1 1 1.6-1.6A1.6 1.6 0 0 1 10 7Zm5 0a1.6 1.6 0 1 1 1.6-1.6A1.6 1.6 0 0 1 15 7Zm3.4 3.4a1.6 1.6 0 1 1 1.6-1.6 1.6 1.6 0 0 1-1.6 1.6Z"/>',
    type: '<path d="M3 4h18v3h-2V6h-5.5v13H16v2H8v-2h2.5V6H5v1H3V4Z"/>',
    paint: '<path d="M7 3h10a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 9h14v3a2 2 0 0 1-2 2h-4v4h-2v-4H7a2 2 0 0 1-2-2v-3Z"/>',
    external: '<path d="M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14V3ZM5 5h5v2H7v10h10v-3h2v5H5V5Z"/>',
    layers: '<path d="M12 2.6 1.9 7.4a1 1 0 0 0 0 1.8l10.1 4.8a1 1 0 0 0 .9 0l10.1-4.8a1 1 0 0 0 0-1.8L12 2.6Zm7.4 8.5L12 14.5 4.6 11.1 2 12.4a1 1 0 0 0 0 1.8l9.6 4.6a1 1 0 0 0 .9 0l9.6-4.6a1 1 0 0 0 0-1.8Z"/>',
  };

  function icon(name, cls) {
    const d = paths[name];
    if (!d) return "";
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : "") + ">" + d + "</svg>";
  }

  /* ---------------- toast ---------------- */

  let toastHost = null;

  function ensureToastHost() {
    if (toastHost && document.body.contains(toastHost)) return toastHost;
    toastHost = document.createElement("div");
    toastHost.className = "toasts";
    toastHost.setAttribute("role", "status");
    toastHost.setAttribute("aria-live", "polite");
    document.body.appendChild(toastHost);
    return toastHost;
  }

  function toast(message, kind) {
    const host = ensureToastHost();
    const node = document.createElement("div");
    node.className = "toast" + (kind ? " toast--" + kind : "");
    node.innerHTML = '<span class="toast__dot"></span><span></span>';
    node.lastElementChild.textContent = message;
    host.appendChild(node);
    setTimeout(() => {
      node.classList.add("is-out");
      setTimeout(() => node.remove(), 320);
    }, kind === "bad" ? 5200 : 3200);
  }

  /* ---------------- modal ---------------- */

  function modal(options) {
    const portal = document.getElementById("portal");
    const overlay = document.createElement("div");
    overlay.className = "modal";

    const panel = document.createElement("div");
    panel.className = "modal__panel" + (options.size === "wide" ? " modal__panel--wide" : options.size === "narrow" ? " modal__panel--narrow" : "");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.innerHTML = options.html || "";
    overlay.appendChild(panel);
    portal.appendChild(overlay);

    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";

    let closed = false;
    function close(result) {
      if (closed) return;
      closed = true;
      overlay.classList.add("is-closing");
      document.removeEventListener("keydown", onKey, true);
      overlay.removeEventListener("wheel", onWheel);
      setTimeout(() => {
        overlay.remove();
        if (!document.querySelector(".modal")) document.body.style.overflow = "";
        // restoring focus must not scroll the page back to the trigger
        if (previousFocus && previousFocus.focus) previousFocus.focus({ preventScroll: true });
        if (typeof options.onClose === "function") options.onClose(result);
      }, 180);
    }

    /* The page behind the dialog is still scrollable; without this a wheel
       flick at the top or bottom of the body scroll-chains into .view and the
       reader comes back to a different position. */
    function onWheel(event) {
      const scroller = event.target.closest(".modal__body");
      if (!scroller) { event.preventDefault(); return; }
      const atTop = scroller.scrollTop <= 0 && event.deltaY < 0;
      const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1 && event.deltaY > 0;
      if (atTop || atBottom) event.preventDefault();
    }

    function onKey(event) {
      if (event.key === "Escape") {
        event.stopPropagation();
        close(null);
        return;
      }
      if (event.key === "Tab") {
        const focusables = panel.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    overlay.addEventListener("mousedown", (event) => {
      if (event.target === overlay && options.dismissable !== false) close(null);
    });
    overlay.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("keydown", onKey, true);

    const closeBtn = panel.querySelector("[data-close]");
    if (closeBtn) closeBtn.addEventListener("click", () => close(null));

    setTimeout(() => {
      const auto = panel.querySelector("[data-autofocus]");
      if (auto) auto.focus({ preventScroll: true });
      else panel.querySelector("button, input, select, textarea")?.focus({ preventScroll: true });
    }, 60);

    return { overlay, panel, close };
  }

  function confirmDialog(opts) {
    return new Promise((resolve) => {
      let answered = false;
      const dialog = modal({
        size: "narrow",
        html:
          '<div class="modal__head">' +
            '<div class="modal__titles">' +
              '<h2 class="modal__title">' + esc(opts.title || "Xác nhận") + "</h2>" +
            "</div>" +
          "</div>" +
          '<div class="modal__body"><div class="confirm">' +
            '<p class="confirm__text">' + (opts.messageHtml || esc(opts.message || "")) + "</p>" +
            '<div style="display:flex;gap:9px;justify-content:flex-end;margin-top:6px">' +
              '<button class="btn btn--ghost" data-close>' + esc(opts.cancelLabel || "Huỷ") + "</button>" +
              '<button class="btn ' + (opts.danger ? "btn--danger" : "btn--primary") + '" data-confirm data-autofocus>' +
                esc(opts.confirmLabel || "Xác nhận") + "</button>" +
            "</div>" +
          "</div></div>",
        onClose: () => { if (!answered) resolve(false); },
      });
      dialog.panel.querySelector("[data-confirm]").addEventListener("click", () => {
        answered = true;
        resolve(true);
        dialog.close();
      });
    });
  }

  /* ---------------- poster card ---------------- */

  function posterBlock(anime, useThumb) {
    const url = useThumb
      ? A.media.thumb(anime.posterKey, anime.posterThumbKey)
      : A.media.url(anime.posterKey);
    if (url) {
      return '<img class="card__img" src="' + esc(url) + '" alt="Poster ' + esc(anime.title) +
        '" loading="lazy" decoding="async" data-poster-for="' + anime.id + '">';
    }
    return '<div class="card__placeholder"><span>' + esc(anime.title) + "</span></div>";
  }

  function ratingChip(anime) {
    if (anime.rating == null) return "";
    return '<span class="rating"><svg viewBox="0 0 24 24" aria-hidden="true">' + paths.star +
      "</svg><b>" + anime.rating.toFixed(1) + "</b></span>";
  }

  function card(anime, index, opts) {
    const options = opts || {};
    const progress = U.progressOf(anime);
    const showProgress = options.showProgress !== false && anime.status === "watching" && progress.percent > 0;
    const subBits = [];
    const firstTag = (anime.extraTags || [])[0];
    if (firstTag) subBits.push(esc(firstTag));
    else if (anime.partNumber > 1) subBits.push("P" + anime.partNumber);
    if (anime.releaseYear) subBits.push(esc(String(anime.releaseYear)));
    if (anime.totalEpisodes) subBits.push(esc(anime.totalEpisodes) + " tập");
    if (!subBits.length) subBits.push(esc(U.statusLabel(anime.status)));

    const statusBadge = options.hideStatus
      ? ""
      : '<span class="badge badge--' + esc(anime.status) + '">' + esc(U.statusLabel(anime.status)) + "</span>";

    const favBadge = anime.isFavorite
      ? '<span class="badge badge--fav" title="Yêu thích" style="color:#ff8fb0;border-color:rgba(255,96,140,.4);background:rgba(60,12,30,.6)">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:10px;height:10px">' + paths.heart + "</svg></span>"
      : "";

    const stackBadge = options.partCount > 1
      ? '<span class="badge badge--stack">' + options.partCount + " phần</span>"
      : "";

    const seriesAttr = options.seriesKey
      ? ' data-series="' + esc(options.seriesKey) + '"'
      : "";

    return (
      '<article class="card" data-anime="' + anime.id + '"' + seriesAttr + ' tabindex="0" role="button" aria-label="' +
        esc(anime.title) + (options.partCount > 1 ? " — " + options.partCount + " phần" : "") + '" style="--i:' + Math.min(index || 0, 18) + '">' +
        '<div class="card__frame">' +
          posterBlock(anime, true) +
          '<div class="card__shade"></div>' +
          '<div class="card__badges">' + statusBadge + favBadge + stackBadge + "</div>" +
          '<button class="card__fav" type="button" data-action="fav" data-id="' + anime.id + '" ' +
            'title="' + (anime.isFavorite ? "Bỏ yêu thích" : "Thêm vào yêu thích") + '" aria-label="Yêu thích">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths.heart + "</svg></button>" +
          '<div class="card__over">' +
            '<h3 class="card__name">' + esc(anime.title) + "</h3>" +
            '<div class="card__sub">' + ratingChip(anime) +
              (anime.rating != null ? "<span>·</span>" : "") +
              subBits.map((b) => "<span>" + b + "</span>").join("<span>·</span>") +
            "</div>" +
            (showProgress
              ? '<div class="card__hoverbar"><div><div class="bar"><div class="bar__fill" style="width:' +
                progress.percent.toFixed(1) + '%"></div></div></div></div>'
              : "") +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function emptyState(opts) {
    return (
      '<div class="empty">' +
        '<div class="empty__art">' +
          '<svg viewBox="0 0 100 100" style="fill:none" stroke="rgba(var(--accent-rgb),.55)" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">' +
            '<rect x="20" y="26" width="27" height="40" rx="4" transform="rotate(-9 33.5 46)" stroke="rgba(var(--accent-rgb),.2)"/>' +
            '<rect x="33" y="20" width="27" height="40" rx="4" stroke="rgba(var(--accent-rgb),.5)"/>' +
            '<path d="M26 70h48" stroke="rgba(var(--accent-rgb),.3)"/>' +
            '<path d="M33 77h34" stroke="rgba(var(--accent-rgb),.16)"/>' +
            '<path d="M68 26a9 9 0 1 0 0 13 11 11 0 0 1 0-13Z" style="fill:rgba(var(--accent-soft-rgb),.26)" stroke="rgba(var(--accent-soft-rgb),.55)"/>' +
            '<circle cx="77" cy="52" r="1.5" style="fill:rgba(var(--accent-soft-rgb),.75)" stroke="none"/>' +
            '<circle cx="24" cy="16" r="1" style="fill:rgba(var(--accent-soft-rgb),.5)" stroke="none"/>' +
            '<circle cx="84" cy="20" r="0.9" style="fill:rgba(var(--accent-soft-rgb),.35)" stroke="none"/>' +
          "</svg>" +
        "</div>" +
        '<h3 class="empty__title">' + esc(opts.title) + "</h3>" +
        '<p class="empty__text">' + esc(opts.text) + "</p>" +
        (opts.actionHtml || "") +
      "</div>"
    );
  }

  function badge(status) {
    return '<span class="badge badge--' + esc(status) + '">' + esc(U.statusLabel(status)) + "</span>";
  }

  A.ui = { icon, toast, modal, confirm: confirmDialog, card, emptyState, badge, posterBlock, ratingChip, paths };
})(window.Archive = window.Archive || {});
