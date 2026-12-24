/* Archive OS — Wallpaper app: manage and preview the desktop wallpaper
   (gradient presets, solid colour, uploaded image with banner-style crop).
   Crop edits are staged in `draft` and committed with the Apply button. */
(function (A) {
  "use strict";

  const U = A.util;
  const esc = U.esc;
  const icon = A.ui.icon;

  let host = null;
  let mounted = false;
  let unsubscribe = null;
  let draft = null;
  let lastKey = null;

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  function draftFrom(applied) {
    return {
      fit: applied.wallpaperFit || "cover",
      zoom: applied.wallpaperZoom || 100,
      fx: applied.wallpaperFocusX == null ? 50 : applied.wallpaperFocusX,
      fy: applied.wallpaperFocusY == null ? 50 : applied.wallpaperFocusY,
    };
  }

  function ensureDraft(applied) {
    if (!draft) draft = draftFrom(applied);
    return draft;
  }

  function effective(applied) {
    const d = ensureDraft(applied);
    return Object.assign({}, applied, {
      wallpaperFit: d.fit,
      wallpaperZoom: d.zoom,
      wallpaperFocusX: d.fx,
      wallpaperFocusY: d.fy,
    });
  }

  function isDirty(applied) {
    const d = draft;
    if (!d) return false;
    const base = draftFrom(applied);
    return d.fit !== base.fit || d.zoom !== base.zoom ||
      Math.abs(d.fx - base.fx) > 0.05 || Math.abs(d.fy - base.fy) > 0.05;
  }

  function currentBg() {
    const app = A.settings.get().appearance;
    if (app.wallpaperType === "image") {
      const url = app.wallpaperKey ? A.media.url(app.wallpaperKey) : "";
      if (url) return 'url("' + url + '") center / cover no-repeat';
      return A.settings.wallpaperCss(Object.assign({}, app, { wallpaperType: "gradient" }));
    }
    return A.settings.wallpaperCss(app);
  }

  function typeLabel(app, dirty) {
    if (dirty) return "Xem trước · chưa áp dụng";
    if (app.wallpaperType === "image" && app.wallpaperKey && A.media.url(app.wallpaperKey)) return "Ảnh tự chọn";
    if (app.wallpaperKey && A.media.url(app.wallpaperKey)) return "Ảnh đã lưu · chưa dùng";
    if (app.wallpaperType === "solid") return "Màu trơn " + app.wallpaperColor;
    const preset = A.settings.WALLPAPERS.find((w) => w.id === app.wallpaperPreset) || A.settings.WALLPAPERS[0];
    return "Gradient " + preset.label;
  }

  function presetCss(w, mode) {
    return mode === "light" ? w.cssLight : w.css;
  }

  function cropBarHtml(app, eff, dirty) {
    const chip = (id, label) =>
      '<button type="button" class="chip' + (eff.wallpaperFit === id ? " is-active" : "") + '" data-wp-fit="' + id + '">' + label + "</button>";
    return (
      '<div class="wp-cropbar">' +
        '<div class="wp-cropbar__group">' +
          '<span class="wp-cropbar__label">Fit</span>' +
          '<div class="chips" id="wpFitChips">' + chip("cover", "Phủ kín") + chip("contain", "Vừa khung") + "</div>" +
        "</div>" +
        '<div class="wp-cropbar__group">' +
          '<span class="wp-cropbar__label">Zoom</span>' +
          '<div class="wp-zoom">' +
            '<button type="button" class="wp-zoom__btn" id="wpZoomOut" aria-label="Thu nhỏ">' + icon("minus") + "</button>" +
            '<span class="wp-zoom__val" id="wpZoomVal">' + Math.round(eff.wallpaperZoom) + "%</span>" +
            '<button type="button" class="wp-zoom__btn" id="wpZoomIn" aria-label="Phóng to">' + icon("plus") + "</button>" +
          "</div>" +
        "</div>" +
        '<div class="wp-cropbar__actions">' +
          '<button type="button" class="btn btn--ghost btn--sm" id="wpCropReset">' + icon("clock") + "Đặt lại</button>" +
          '<button type="button" class="btn btn--primary btn--sm" id="wpCropApply"' + (dirty ? "" : " disabled") + ">" + icon("check") + "Áp dụng</button>" +
        "</div>" +
      "</div>" +
      '<p class="wp-crophint">' + icon("info") + "Kéo ảnh trong khung để căn vị trí · cuộn chuột để zoom · double-click về 100% · bấm Áp dụng để lưu</p>"
    );
  }

  function render() {
    if (!mounted || !host) return;
    const app = A.settings.get().appearance;
    const hasImage = Boolean(app.wallpaperKey && A.media.url(app.wallpaperKey));
    if (lastKey !== app.wallpaperKey) { draft = null; lastKey = app.wallpaperKey; }
    const eff = hasImage ? effective(app) : app;
    const dirty = hasImage && (isDirty(app) || app.wallpaperType !== "image");
    const mode = app.mode === "light" ? "light" : "dark";
    const imgCss = hasImage ? A.settings.wallpaperImageCss(eff) : "";
    const imgUrl = hasImage ? A.media.url(app.wallpaperKey) : "";

    host.innerHTML =
      '<div class="wp-app">' +
        '<div class="wp-head">' +
          '<div>' +
            '<h1 class="wp-title">Wallpaper</h1>' +
            '<p class="wp-sub">Chọn hình nền cho màn hình máy. Thay đổi được lưu ngay vào kho dữ liệu trên máy này.</p>' +
          "</div>" +
        "</div>" +

        '<section class="wp-imagecard">' +
          '<div class="wp-hero' + (hasImage ? " wp-crop wp-crop--image" : "") + '" id="wpHero"' +
            (hasImage ? "" : ' style="background:' + esc(currentBg()) + '"') + ">" +
            (hasImage ? '<img class="wp-crop__img" id="wpHeroImg" src="' + esc(imgUrl) + '" alt="" draggable="false" style="' + imgCss + '">' : "") +
            '<div class="wp-hero__shade"></div>' +
            '<div class="wp-hero__meta">' +
              '<span class="wp-hero__label">Hình nền hiện tại</span>' +
              '<span class="wp-hero__value" id="wpHeroValue">' + esc(typeLabel(app, dirty)) + "</span>" +
            "</div>" +
          "</div>" +

          '<div class="wp-imagebar">' +
            '<div class="wp-actions">' +
              '<button type="button" class="btn ' + (hasImage ? "btn--soft" : "btn--primary") + ' btn--sm" id="wpUpload">' + icon("upload") + (hasImage ? "Đổi ảnh nền" : "Tải ảnh nền") + "</button>" +
              (hasImage ? '<button type="button" class="btn btn--ghost btn--sm" id="wpClear">' + icon("trash") + "Bỏ ảnh nền</button>" : "") +
              '<input type="file" id="wpFile" accept="image/*" hidden />' +
            "</div>" +
            (hasImage ? cropBarHtml(app, eff, dirty) : '<p class="wp-crophint">' + icon("info") + "Chưa có ảnh nền tự chọn · hỗ trợ JPG, PNG, WEBP, nén tối đa 2560px</p>") +
          "</div>" +
        "</section>" +

        '<section class="wp-section">' +
          '<div class="wp-section__head">' +
            '<h2 class="wp-section__title">' + icon("layers") + "Gradient</h2>" +
            '<span class="wp-section__hint">' + A.settings.WALLPAPERS.length + " preset</span>" +
          "</div>" +
          '<div class="wp-grid" id="wpPresets">' +
            A.settings.WALLPAPERS.map((w) =>
              '<button type="button" class="wp-tile' + (app.wallpaperType === "gradient" && app.wallpaperPreset === w.id ? " is-active" : "") + '" data-wp-preset="' + esc(w.id) + '" title="' + esc(w.label) + '">' +
                '<span class="wp-tile__art" style="background:' + esc(presetCss(w, mode)) + '"></span>' +
                '<span class="wp-tile__name">' + esc(w.label) + "</span>" +
              "</button>"
            ).join("") +
          "</div>" +
        "</section>" +

        '<section class="wp-section">' +
          '<div class="wp-section__head">' +
            '<h2 class="wp-section__title">' + icon("paint") + "Màu trơn</h2>" +
            '<span class="wp-section__hint">Một màu nền duy nhất</span>' +
          "</div>" +
          '<div class="wp-solid">' +
            '<div class="color-input">' +
              '<input type="color" id="wpSolidPicker" aria-label="Chọn màu nền trơn" />' +
              '<input class="input" id="wpSolidHex" maxlength="7" spellcheck="false" placeholder="#0b0a16" />' +
            "</div>" +
            '<button type="button" class="btn btn--ghost btn--sm" id="wpSolidApply">' + icon("check") + "Dùng màu này</button>" +
          "</div>" +
          '<div class="field__error" id="wpSolidErr"></div>' +
        "</section>" +
      "</div>";

    wire(app);
  }

  function syncCropDom() {
    const app = A.settings.get().appearance;
    if (!draft) return;
    const eff = effective(app);
    const img = host && host.querySelector("#wpHeroImg");
    if (img) img.style.cssText = A.settings.wallpaperImageCss(eff);
    const chips = host && host.querySelector("#wpFitChips");
    if (chips) {
      chips.querySelectorAll("[data-wp-fit]").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.wpFit === eff.wallpaperFit);
      });
    }
    const zoomVal = host && host.querySelector("#wpZoomVal");
    if (zoomVal) zoomVal.textContent = Math.round(eff.wallpaperZoom) + "%";
    const dirty = isDirty(app) || app.wallpaperType !== "image";
    const applyBtn = host && host.querySelector("#wpCropApply");
    if (applyBtn) applyBtn.disabled = !dirty;
    const heroValue = host && host.querySelector("#wpHeroValue");
    if (heroValue) heroValue.textContent = typeLabel(app, dirty);
  }

  /* Map pointer movement to focus percentages. The image is rendered larger than the
     frame by (rendered - frame) pixels; dragging right moves the visible window left,
     which lowers the object-position X percentage. Edits stay in `draft` until Apply. */
  function setupCrop(hero, img) {
    let drag = null;
    let raf = 0;
    let pending = null;

    function overflow() {
      const app = A.settings.get().appearance;
      const eff = effective(app);
      const fit = eff.wallpaperFit || "cover";
      const zoom = clamp(eff.wallpaperZoom || 100, 100, 200) / 100;
      const rect = hero.getBoundingClientRect();
      if (fit === "contain") return { x: 0, y: 0 };
      const nw = img.naturalWidth || rect.width;
      const nh = img.naturalHeight || rect.height;
      const base = Math.max(rect.width / nw, rect.height / nh);
      return { x: nw * base * zoom - rect.width, y: nh * base * zoom - rect.height };
    }

    function canDrag() {
      if ((ensureDraft(A.settings.get().appearance).fit || "cover") === "contain") return false;
      const o = overflow();
      return o.x > 0.5 || o.y > 0.5;
    }

    function updateCursor() {
      hero.classList.toggle("is-draggable", canDrag());
    }

    img.addEventListener("load", updateCursor);
    updateCursor();

    hero.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !canDrag()) return;
      const d = ensureDraft(A.settings.get().appearance);
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        fx: d.fx,
        fy: d.fy,
      };
      hero.setPointerCapture(event.pointerId);
      hero.classList.add("is-dragging");
      event.preventDefault();
    });

    hero.addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const o = overflow();
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      const nextX = o.x > 0.5 ? clamp(drag.fx - (dx / o.x) * 100, 0, 100) : drag.fx;
      const nextY = o.y > 0.5 ? clamp(drag.fy - (dy / o.y) * 100, 0, 100) : drag.fy;
      pending = { fx: Math.round(nextX * 10) / 10, fy: Math.round(nextY * 10) / 10 };
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          if (!pending || !draft) return;
          draft.fx = pending.fx;
          draft.fy = pending.fy;
          pending = null;
          syncCropDom();
        });
      }
    });

    function endDrag(event) {
      if (!drag || event.pointerId !== drag.pointerId) return;
      drag = null;
      hero.classList.remove("is-dragging");
      try { hero.releasePointerCapture(event.pointerId); } catch (e) {}
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (pending && draft) {
        draft.fx = pending.fx;
        draft.fy = pending.fy;
        pending = null;
        syncCropDom();
      }
      updateCursor();
    }
    hero.addEventListener("pointerup", endDrag);
    hero.addEventListener("pointercancel", endDrag);

    hero.addEventListener("wheel", (event) => {
      event.preventDefault();
      const d = ensureDraft(A.settings.get().appearance);
      const step = event.deltaY < 0 ? 5 : -5;
      const next = clamp(Math.round((d.zoom + step) / 5) * 5, 100, 200);
      if (next === d.zoom) return;
      d.zoom = next;
      syncCropDom();
      updateCursor();
    }, { passive: false });

    hero.addEventListener("dblclick", (event) => {
      event.preventDefault();
      const d = ensureDraft(A.settings.get().appearance);
      d.zoom = 100;
      syncCropDom();
      updateCursor();
    });
  }

  function wire(app) {
    const hero = host.querySelector("#wpHero");
    const heroImg = host.querySelector("#wpHeroImg");
    if (hero && heroImg) setupCrop(hero, heroImg);

    const fitChips = host.querySelector("#wpFitChips");
    if (fitChips) {
      fitChips.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-wp-fit]");
        if (!btn) return;
        ensureDraft(A.settings.get().appearance).fit = btn.dataset.wpFit;
        syncCropDom();
        if (hero && heroImg) hero.classList.toggle("is-draggable", canDragHero(hero, heroImg));
      });
    }
    const zoomIn = host.querySelector("#wpZoomIn");
    const zoomOut = host.querySelector("#wpZoomOut");
    const stepZoom = (delta) => {
      const d = ensureDraft(A.settings.get().appearance);
      d.zoom = clamp(Math.round((d.zoom + delta) / 5) * 5, 100, 200);
      syncCropDom();
    };
    if (zoomIn) zoomIn.addEventListener("click", () => stepZoom(10));
    if (zoomOut) zoomOut.addEventListener("click", () => stepZoom(-10));

    const reset = host.querySelector("#wpCropReset");
    if (reset) {
      reset.addEventListener("click", () => {
        draft = { fit: "cover", zoom: 100, fx: 50, fy: 50 };
        syncCropDom();
        if (hero && heroImg) hero.classList.toggle("is-draggable", canDragHero(hero, heroImg));
      });
    }

    const applyBtn = host.querySelector("#wpCropApply");
    if (applyBtn) {
      applyBtn.addEventListener("click", () => {
        const applied = A.settings.get().appearance;
        if (!draft && applied.wallpaperType === "image") return;
        const committed = draft || draftFrom(applied);
        if (applied.wallpaperType === "image" && !isDirty(applied)) return;
        draft = null;
        A.settings.update({ appearance: {
          wallpaperType: "image",
          wallpaperFit: committed.fit,
          wallpaperZoom: committed.zoom,
          wallpaperFocusX: committed.fx,
          wallpaperFocusY: committed.fy,
        } });
        A.ui.toast("Đã áp dụng hình nền.", "good");
        render();
      });
    }

    const presets = host.querySelector("#wpPresets");
    if (presets) {
      presets.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-wp-preset]");
        if (!btn) return;
        draft = null;
        A.settings.setAppearance({ wallpaperType: "gradient", wallpaperPreset: btn.dataset.wpPreset });
        render();
      });
    }

    const picker = host.querySelector("#wpSolidPicker");
    const hex = host.querySelector("#wpSolidHex");
    const err = host.querySelector("#wpSolidErr");
    if (picker && hex) {
      picker.value = app.wallpaperColor;
      hex.value = app.wallpaperColor;
      picker.addEventListener("input", () => {
        hex.value = picker.value;
        err.textContent = "";
      });
      picker.addEventListener("change", () => {
        draft = null;
        A.settings.setAppearance({ wallpaperType: "solid", wallpaperColor: picker.value });
        render();
      });
    }
    const applySolid = () => {
      const value = A.settings.normaliseHex(hex.value);
      if (!value) { err.textContent = "Mã màu phải dạng #rrggbb."; return; }
      err.textContent = "";
      draft = null;
      A.settings.setAppearance({ wallpaperType: "solid", wallpaperColor: value });
      render();
    };
    const solidBtn = host.querySelector("#wpSolidApply");
    if (solidBtn) solidBtn.addEventListener("click", applySolid);
    if (hex) {
      hex.addEventListener("keydown", (event) => {
        if (event.key === "Enter") { event.preventDefault(); applySolid(); }
      });
    }

    const file = host.querySelector("#wpFile");
    const uploadBtn = host.querySelector("#wpUpload");
    if (uploadBtn && file) uploadBtn.addEventListener("click", () => file.click());
    if (file) {
      file.addEventListener("change", async () => {
        const picked = file.files && file.files[0];
        file.value = "";
        if (!picked) return;
        try {
          const previous = A.settings.get().appearance.wallpaperKey;
          const result = await A.db.importImage(picked, "wallpaper");
          draft = null;
          lastKey = result.key;
          A.settings.update({ appearance: { wallpaperKey: result.key, wallpaperType: "image" } });
          if (previous && previous !== result.key) {
            A.db.deleteAsset(previous).catch(() => {});
            A.media.forget(previous);
          }
          A.ui.toast("Đã đặt ảnh nền.", "good");
          render();
        } catch (errObj) {
          A.ui.toast(errObj.message || "Không xử lý được ảnh.", "bad");
        }
      });
    }

    const clearBtn = host.querySelector("#wpClear");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        const key = A.settings.get().appearance.wallpaperKey;
        if (key) {
          A.db.deleteAsset(key).catch(() => {});
          A.media.forget(key);
        }
        draft = null;
        A.settings.setAppearance({ wallpaperKey: null, wallpaperType: "gradient" });
        A.ui.toast("Đã bỏ ảnh nền.", "good");
        render();
      });
    }
  }

  /* mirror of setupCrop.canDrag for the fit-chip handler outside the closure */
  function canDragHero(hero, img) {
    const app = A.settings.get().appearance;
    const d = ensureDraft(app);
    if (d.fit === "contain") return false;
    const zoom = clamp(d.zoom || 100, 100, 200) / 100;
    const rect = hero.getBoundingClientRect();
    const nw = img.naturalWidth || rect.width;
    const nh = img.naturalHeight || rect.height;
    const base = Math.max(rect.width / nw, rect.height / nh);
    return (nw * base * zoom - rect.width > 0.5) || (nh * base * zoom - rect.height > 0.5);
  }

  function toolsHtml() {
    return '<span class="tb-title-note">' + icon("wallpaper") + "Hình nền máy</span>";
  }

  function mount(hostEl) {
    host = hostEl;
    mounted = true;
    draft = null;
    if (!unsubscribe) {
      unsubscribe = A.settings.subscribe(() => { if (mounted) render(); });
    }
    render();
  }

  function unmount() {
    mounted = false;
    draft = null;
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
  }

  function reload() { if (mounted) render(); }

  A.wallpaperApp = { mount, unmount, toolsHtml, wireTools() {}, reload };
})(window.Archive = window.Archive || {});
