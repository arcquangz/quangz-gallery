/* Archive OS — shared UI primitives (ported from archive-web/components.js) */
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
    home: '<path d="M12 3 2.5 11h2.7v9h5v-6h3.6v6h5v-9h2.7Z"/>',
    sun: '<path d="M12 7.4a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2ZM12 2v2.3M12 19.7V22M2 12h2.3M19.7 12H22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M19.1 4.9l-1.6 1.6M6.5 17.5l-1.6 1.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    moon: '<path d="M20.4 14.6A8.6 8.6 0 0 1 9.4 3.6a8.8 8.8 0 1 0 11 11Z"/>',
    note: '<path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 4v2h10V7H7Zm0 4v2h10v-2H7Zm0 4v2h6v-2H7Z"/>',
    gear: '<path d="M12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Zm9.2 4.6-1.9 1.1a7.3 7.3 0 0 1-.8 1.9l.5 2.1-1.7 1.7-2.1-.5a7.3 7.3 0 0 1-1.9.8L12 22l-1.2-1.9a7.3 7.3 0 0 1-1.9-.8l-2.1.5-1.7-1.7.5-2.1a7.3 7.3 0 0 1-.8-1.9L3 13l1.9-1.2a7.3 7.3 0 0 1 .8-1.9l-.5-2.1 1.7-1.7 2.1.5a7.3 7.3 0 0 1 1.9-.8L12 2l1.2 1.9a7.3 7.3 0 0 1 1.9.8l2.1-.5 1.7 1.7-.5 2.1a7.3 7.3 0 0 1 .8 1.9L21 12l-1.8 1Z" fill-rule="evenodd"/>',
    info: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-6h2v6Zm0-8h-2V7h2v2Z"/>',
    wallpaper: '<path d="M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5Zm2 11 4.5-5 3.4 4.2 2.2-2.6L19 17H5Z"/>',
    bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.2L5 21V4a1 1 0 0 1 1-1Z"/>',
    x: '<path d="m18.3 5.7-1.4-1.4-4.9 4.9-4.9-4.9-1.4 1.4 4.9 4.9-4.9 4.9 1.4 1.4 4.9-4.9 4.9 4.9 1.4-1.4-4.9-4.9Z"/>',
  };

  function icon(name, cls) {
    const d = paths[name];
    if (!d) return "";
    const filled = name !== "sun";
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : "") +
      ' fill="' + (filled ? "currentColor" : "none") + '">' + d + "</svg>";
  }

  /* ---------------- toast ---------------- */

  function toast(message, kind) {
    const host = document.getElementById("toasts");
    if (!host) return;
    const node = document.createElement("div");
    node.className = "toast" + (kind === "bad" ? " toast--bad" : kind === "good" ? " toast--good" : "");
    node.innerHTML = '<span class="toast__dot"></span><span></span>';
    node.lastElementChild.textContent = message;
    host.appendChild(node);
    setTimeout(() => {
      node.classList.add("is-out");
      setTimeout(() => node.remove(), 320);
    }, kind === "bad" ? 4600 : 3000);
  }

  /* ---------------- sheet/modal ---------------- */

  function modal(options) {
    const portal = document.getElementById("portal");
    const overlay = document.createElement("div");
    overlay.className = "moverlay";

    const panel = document.createElement("div");
    panel.className = "msheet" + (options.size === "wide" ? " msheet--wide" : options.size === "narrow" ? " msheet--narrow" : "");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.innerHTML = options.html || "";
    overlay.appendChild(panel);
    portal.appendChild(overlay);

    const previousFocus = document.activeElement;
    let closed = false;

    function close(result) {
      if (closed) return;
      closed = true;
      overlay.classList.add("is-closing");
      document.removeEventListener("keydown", onKey, true);
      overlay.removeEventListener("wheel", onWheel);
      setTimeout(() => {
        overlay.remove();
        if (previousFocus && previousFocus.focus && document.body.contains(previousFocus)) {
          previousFocus.focus({ preventScroll: true });
        }
        if (typeof options.onClose === "function") options.onClose(result);
      }, 170);
    }

    function onWheel(event) {
      const scroller = event.target.closest(".msheet__body");
      if (!scroller) { event.preventDefault(); return; }
      const atTop = scroller.scrollTop <= 0 && event.deltaY < 0;
      const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1 && event.deltaY > 0;
      if (atTop || atBottom) event.preventDefault();
    }

    function onKey(event) {
      const overlays = portal.querySelectorAll(".moverlay");
      const top = overlays[overlays.length - 1];
      if (top !== overlay) return;
      if (event.key === "Escape") {
        event.stopPropagation();
        if (options.dismissable !== false) close(null);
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

    panel.querySelectorAll("[data-close]").forEach((btn) => btn.addEventListener("click", () => close(null)));

    setTimeout(() => {
      const auto = panel.querySelector("[data-autofocus]");
      if (auto) auto.focus({ preventScroll: true });
      else {
        const first = panel.querySelector("button, input, select, textarea");
        if (first) first.focus({ preventScroll: true });
      }
    }, 70);

    return { overlay, panel, close };
  }

  function confirmDialog(opts) {
    return new Promise((resolve) => {
      let answered = false;
      const dialog = modal({
        size: "narrow",
        html:
          '<div class="msheet__head">' +
            '<div class="msheet__titles">' +
              '<h2 class="msheet__title">' + esc(opts.title || "Xác nhận") + "</h2>" +
            "</div>" +
          "</div>" +
          '<div class="msheet__body"><div class="confirm">' +
            '<p class="confirm__text">' + (opts.messageHtml || esc(opts.message || "")) + "</p>" +
            '<div class="confirm__actions">' +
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

  /* ---------------- cover art + cards ---------------- */

  function coverArt(anime, useThumb) {
    const url = useThumb
      ? A.media.thumb(anime.posterKey, anime.posterThumbKey)
      : A.media.url(anime.posterKey);
    if (url) {
      return '<img class="acard__img" src="' + esc(url) + '" alt="Poster ' + esc(anime.title) +
        '" loading="lazy" decoding="async" draggable="false">';
    }
    const h = U.hueOf(anime.title);
    const motif = U.motifOf(anime.title);
    return '<div class="gen" data-motif="' + motif + '" style="--h:' + h + '">' +
      '<div class="gen__art"></div><div class="gen__grain"></div><div class="gen__shade"></div>' +
      '<span class="gen__title">' + esc(anime.title) + "</span></div>";
  }

  function posterBlock(anime, useThumb) {
    return coverArt(anime, useThumb);
  }

  function ratingChip(anime) {
    if (anime.rating == null) return "";
    return '<span class="rating-chip">' + icon("star") + "<b>" + Number(anime.rating).toFixed(1) + "</b></span>";
  }

  function badge(status) {
    return '<span class="badge badge--' + esc(status) + '">' + esc(U.statusLabel(status)) + "</span>";
  }

  function partCount(part) {
    const total = Number(part.totalEpisodes) || 0;
    const watched = Math.max(0, Number(part.currentEpisode) || 0);
    return total ? Math.min(watched, total) + "/" + total + " tập" : watched + " tập";
  }

  function card(anime, index, opts) {
    const options = opts || {};
    const parts = Array.isArray(options.parts) ? U.sortParts(options.parts) : null;
    const grouped = Boolean(parts && parts.length > 1);
    const labels = grouped ? U.partLabels(parts) : null;
    let progress = U.progressOf(anime);
    if (grouped) {
      let watched = 0;
      let total = 0;
      parts.forEach((part) => {
        const t = Number(part.totalEpisodes) || 0;
        const c = Math.max(0, Number(part.currentEpisode) || 0);
        watched += t ? Math.min(c, t) : c;
        total += t;
      });
      progress = { percent: total > 0 ? Math.min(100, (watched / total) * 100) : 0 };
    }
    const showProgress = options.showProgress !== false && progress.percent > 0;
    const subBits = [];
    if (!grouped) {
      const tag = U.explicitPartLabel(anime) || ((anime.partNumber || 1) > 1 ? "SS" + anime.partNumber : "");
      if (tag) subBits.push(esc(tag));
      if (anime.releaseYear) subBits.push(esc(String(anime.releaseYear)));
      if (anime.totalEpisodes) subBits.push(esc(anime.currentEpisode + "/" + anime.totalEpisodes) + " tập");
      else if (Number(anime.currentEpisode) > 0) subBits.push(esc(String(anime.currentEpisode)) + " tập");
    } else if (anime.releaseYear) {
      subBits.push(esc(String(anime.releaseYear)));
    }
    if (!subBits.length && !grouped) subBits.push(esc(U.statusLabel(anime.status)));

    const statusBadge = options.hideStatus ? "" : badge(anime.status);
    const favBadge = anime.isFavorite ? '<span class="badge badge--fav" title="Yêu thích">' + icon("heart") + "</span>" : "";
    const stackBadge = grouped ? '<span class="badge badge--stack">' + parts.length + " phần</span>" : "";
    const seriesAttr = grouped && options.seriesKey ? ' data-series="' + esc(options.seriesKey) + '"' : "";
    const partsHtml = grouped
      ? '<div class="acard__parts">' + parts.map((part) => {
          const label = labels.get(part) || U.partLabel(part, parts);
          return '<span class="acard__part" title="' + esc(part.title) + '">' +
            "<b>" + esc(label) + "</b>" +
            "<span>" + esc(partCount(part)) + "</span>" +
          "</span>";
        }).join("") + "</div>"
      : "";

    const heading = grouped && options.title ? String(options.title) : anime.title;
    return (
      '<article class="acard" data-anime="' + anime.id + '"' + seriesAttr + ' tabindex="0" role="button" aria-label="' +
        esc(heading) + (grouped ? " — " + parts.length + " phần" : "") + '" style="--i:' + Math.min(index || 0, 16) + '">' +
        '<div class="acard__frame">' +
          coverArt(anime, true) +
          '<div class="acard__shade"></div>' +
          '<div class="acard__badges">' + statusBadge + '<span class="acard__badges-right">' + favBadge + stackBadge + "</span></div>" +
          '<button class="acard__fav" type="button" data-action="fav" data-id="' + anime.id + '" ' +
            'title="' + (anime.isFavorite ? "Bỏ yêu thích" : "Thêm vào yêu thích") + '" aria-label="Yêu thích">' +
            icon("heart") + "</button>" +
          '<div class="acard__over">' +
            '<h3 class="acard__name">' + esc(heading) + "</h3>" +
            '<div class="acard__sub">' + ratingChip(anime) +
              (anime.rating != null ? "<span>·</span>" : "") +
              subBits.map((b) => "<span>" + b + "</span>").join("<span>·</span>") +
            "</div>" +
            partsHtml +
          "</div>" +
          (showProgress
            ? '<div class="acard__progress"><i style="width:' + progress.percent.toFixed(1) + '%"></i></div>'
            : "") +
        "</div>" +
      "</article>"
    );
  }

  function emptyState(opts) {
    return (
      '<div class="aempty">' +
        '<div class="aempty__art">' + icon("layers") + "</div>" +
        '<h3 class="aempty__title">' + esc(opts.title) + "</h3>" +
        '<p class="aempty__text">' + esc(opts.text) + "</p>" +
        (opts.actionHtml || "") +
      "</div>"
    );
  }

  A.ui = { icon, toast, modal, confirm: confirmDialog, card, emptyState, badge, posterBlock, ratingChip, coverArt, paths };
})(window.Archive = window.Archive || {});
