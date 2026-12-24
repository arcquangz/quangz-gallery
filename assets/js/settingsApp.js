/* Archive OS — Settings app
   Ported from archive-web/assets/js/pages.js (settings + chooseImportMode)
   plus appearance: light/dark mode and wallpaper (gradient preset / solid / image). */
(function (A) {
  "use strict";

  const U = A.util;
  const esc = U.esc;
  const icon = A.ui.icon;

  let host = null;
  let mounted = false;

  function iconMarkupPreview() {
    const brand = A.settings.get().brand;
    return '<img src="' + esc(A.settings.iconUrl(brand)) + '" alt="">';
  }

  function chooseImportMode(payload) {
    return new Promise((resolve) => {
      let answered = false;
      const dialog = A.ui.modal({
        size: "narrow",
        html:
          '<div class="msheet__head"><div class="msheet__titles">' +
            '<h2 class="msheet__title">Phục hồi dữ liệu</h2>' +
            '<p class="msheet__sub">Bản sao lưu có ' + payload.anime.length + " anime · " +
              (Array.isArray(payload.assets) ? payload.assets.length : 0) + " ảnh" +
              (Array.isArray(payload.notes) ? " · " + payload.notes.length + " ghi chú" : "") + "</p>" +
          "</div></div>" +
          '<div class="msheet__body"><div class="confirm">' +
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

  function appearanceHtml() {
    const app = A.settings.get().appearance;
    return (
      '<section class="settings__card">' +
        '<div class="settings__head">' +
          '<span class="settings__icon">' + icon("wallpaper") + "</span>" +
          "<div><h2 class=\"settings__title\">Hiển thị</h2>" +
            '<p class="settings__desc">Chế độ sáng / tối và hình nền máy. Hình nền nhận preset gradient, màu trơn, hoặc ảnh tự chọn lưu trong IndexedDB.</p></div>' +
        "</div>" +
        '<div class="field">' +
          '<span class="field__label">Giao diện</span>' +
          '<div class="chips" id="shellChips">' +
            '<button type="button" class="chip' + (app.shell === "os" ? " is-active" : "") + '" data-shell-choice="os">' + icon("layers") + "macOS</button>" +
            '<button type="button" class="chip' + (app.shell === "classic" ? " is-active" : "") + '" data-shell-choice="classic">' + icon("grid") + "Classic</button>" +
          "</div>" +
          '<p class="field__hint">Classic dùng thanh điều hướng và topbar kiểu web cũ. Đổi giao diện sẽ tải lại trang.</p>' +
        "</div>" +
        '<div class="field" style="margin-top:14px">' +
          '<span class="field__label">Chế độ</span>' +
          '<div class="chips" id="modeChips">' +
            '<button type="button" class="chip' + (app.mode === "dark" ? " is-active" : "") + '" data-mode-choice="dark">' + icon("moon") + "Tối</button>" +
            '<button type="button" class="chip' + (app.mode === "light" ? " is-active" : "") + '" data-mode-choice="light">' + icon("sun") + "Sáng</button>" +
          "</div>" +
        "</div>" +
        '<div class="field" style="margin-top:14px">' +
          '<span class="field__label">Kiểu hình nền</span>' +
          '<div class="chips" id="wallTypeChips">' +
            '<button type="button" class="chip' + (app.wallpaperType === "gradient" ? " is-active" : "") + '" data-wall-type="gradient">Gradient</button>' +
            '<button type="button" class="chip' + (app.wallpaperType === "solid" ? " is-active" : "") + '" data-wall-type="solid">Màu trơn</button>' +
            '<button type="button" class="chip' + (app.wallpaperType === "image" ? " is-active" : "") + '" data-wall-type="image">Ảnh</button>' +
          "</div>" +
        "</div>" +
        '<div class="field" id="wallGradientBox" style="margin-top:14px"' + (app.wallpaperType === "gradient" ? "" : " hidden") + ">" +
          '<span class="field__label">Preset gradient</span>' +
          '<div class="swatches" id="wallPresets">' +
            A.settings.WALLPAPERS.map((w) =>
              '<button type="button" class="swatch' + (app.wallpaperPreset === w.id ? " is-active" : "") + '" data-wall-preset="' + w.id + '" title="' + esc(w.label) + '">' +
                '<span class="swatch__dot swatch__dot--wall" style="background:' + w.css + '"></span>' +
                '<span class="swatch__label">' + esc(w.label) + "</span>" +
              "</button>"
            ).join("") +
          "</div>" +
        "</div>" +
        '<div class="field" id="wallSolidBox" style="margin-top:14px"' + (app.wallpaperType === "solid" ? "" : " hidden") + ">" +
          '<span class="field__label">Màu nền trơn</span>' +
          '<div class="color-input">' +
            '<input type="color" id="wallColorPicker" aria-label="Chọn màu nền trơn" />' +
            '<input class="input" id="wallColorHex" maxlength="7" spellcheck="false" placeholder="#0b0a16" />' +
          "</div>" +
          '<div class="field__error" data-error="wallcolor"></div>' +
        "</div>" +
        '<div class="field" id="wallImageBox" style="margin-top:14px"' + (app.wallpaperType === "image" ? "" : " hidden") + ">" +
          '<span class="field__label">Ảnh nền</span>' +
          '<div class="wall-preview" id="wallPreview"></div>' +
          '<div class="settings__actions">' +
            '<button type="button" class="btn btn--soft btn--sm" id="wallUpload">' + icon("upload") + "Tải ảnh nền</button>" +
            '<button type="button" class="btn btn--ghost btn--sm" id="wallClear">' + icon("trash") + "Bỏ ảnh nền</button>" +
          "</div>" +
          '<input type="file" id="wallFile" accept="image/*" hidden />' +
          '<p class="field__hint">Ảnh được nén tối đa 2560px và lưu cùng kho dữ liệu.</p>' +
        "</div>" +
      "</section>"
    );
  }

  function render() {
    if (!mounted || !host) return;
    const stats = A.state.stats();
    const brand = A.settings.get().brand;

    host.innerHTML =
      '<div class="view__inner">' +
        '<div class="page-head"><div>' +
          '<h1 class="page-title">Settings</h1>' +
          '<p class="page-sub">Quản lý giao diện, dữ liệu cục bộ, sao lưu và phục hồi archive của bạn.</p>' +
        "</div></div>" +
        '<div class="settings">' +

          appearanceHtml() +

          '<section class="settings__card">' +
            '<div class="settings__head">' +
              '<span class="settings__icon">' + icon("palette") + "</span>" +
              '<div><h2 class="settings__title">Màu sắc</h2>' +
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
              '<div class="brand-editor__preview has-image" id="iconPreview">' + iconMarkupPreview() + "</div>" +
              '<div class="brand-editor__fields">' +
                '<p class="field__hint">Icon lấy từ ảnh bạn tải lên. Chưa có ảnh thì dùng icon mặc định.</p>' +
                '<div class="settings__actions">' +
                  '<button type="button" class="btn btn--soft btn--sm" id="iconUpload">' + icon("upload") + "Tải ảnh icon</button>" +
                  '<button type="button" class="btn btn--ghost btn--sm" id="iconClear">' + icon("trash") + "Bỏ ảnh</button>" +
                "</div>" +
                '<input type="file" id="iconFile" accept="image/*" hidden />' +
              "</div>" +
            "</div>" +
          "</section>" +

          '<section class="settings__card">' +
            '<div class="settings__head">' +
              '<span class="settings__icon">' + icon("external") + "</span>" +
              '<div><h2 class="settings__title">Miền xem animevietsub</h2>' +
                '<p class="settings__desc">Trang animevietsub đôi khi đổi miền. Nhập miền mới — link cũ vẫn mở đúng miền, và có thể thay miền cho toàn bộ link đã lưu.</p></div>' +
            "</div>" +
            '<div class="field">' +
              '<label class="field__label" for="avsDomainInput">Miền animevietsub</label>' +
              '<input class="input" id="avsDomainInput" maxlength="120" placeholder="animevietsub.zone" spellcheck="false" autocomplete="off" />' +
              '<div class="field__error" data-error="avsDomain"></div>' +
              '<p class="field__hint">Chỉ đổi phần tên miền, giữ nguyên đường dẫn phim. VD: animevietsub.zone → animevietsub.best</p>' +
            "</div>" +
            '<div class="settings__actions">' +
              '<button type="button" class="btn btn--soft btn--sm" id="avsSave">' + icon("check") + "Lưu miền</button>" +
              '<button type="button" class="btn btn--ghost btn--sm" id="avsRewrite">' + icon("layers") + "Đổi miền cho tất cả link</button>" +
            "</div>" +
          "</section>" +

          '<section class="settings__card">' +
            '<div class="settings__head">' +
              '<span class="settings__icon">' + icon("user") + "</span>" +
              '<div><h2 class="settings__title">Profile</h2>' +
                '<p class="settings__desc">Ảnh đại diện, giới thiệu và liên kết cá nhân hiển thị ở app Bio.</p></div>' +
            "</div>" +
            '<div class="settings__actions">' +
              '<button type="button" class="btn btn--soft" id="settingsOpenBio">' + icon("user") + "Mở app Bio</button>" +
              '<button type="button" class="btn btn--ghost" id="settingsEditProfile">' + icon("edit") + "Sửa nhanh</button>" +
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
              '<div><h2 class="settings__title">Sao lưu &amp; phục hồi</h2>' +
                '<p class="settings__desc">Xuất toàn bộ archive — thông tin, poster, banner, ghi chú — thành một tệp JSON duy nhất. ' +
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
              '<div><h2 class="settings__title">Thống kê archive</h2>' +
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
                '<div class="about__name" id="aboutName">' + esc(brand.name) + "</div>" +
                '<div class="about__tag" id="aboutTag">' + esc(brand.tagline) + "</div>" +
                '<div class="about__by" id="aboutBy">' + esc(brand.sealLabel + " — " + brand.sealName) + "</div>" +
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

    mountControls();
  }

  function mountControls() {
    /* ---------- appearance: mode + wallpaper ---------- */
    const shellChips = host.querySelector("#shellChips");
    const modeChips = host.querySelector("#modeChips");
    const wallTypeChips = host.querySelector("#wallTypeChips");
    const gradientBox = host.querySelector("#wallGradientBox");
    const solidBox = host.querySelector("#wallSolidBox");
    const imageBox = host.querySelector("#wallImageBox");
    const wallPresets = host.querySelector("#wallPresets");
    const wallColorPicker = host.querySelector("#wallColorPicker");
    const wallColorHex = host.querySelector("#wallColorHex");
    const wallColorErr = host.querySelector('[data-error="wallcolor"]');
    const wallPreview = host.querySelector("#wallPreview");
    const wallFile = host.querySelector("#wallFile");

    function syncAppearance() {
      const app = A.settings.get().appearance;
      modeChips.querySelectorAll("[data-mode-choice]").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.modeChoice === app.mode);
      });
      wallTypeChips.querySelectorAll("[data-wall-type]").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.wallType === app.wallpaperType);
      });
      gradientBox.hidden = app.wallpaperType !== "gradient";
      solidBox.hidden = app.wallpaperType !== "solid";
      imageBox.hidden = app.wallpaperType !== "image";
      wallPresets.querySelectorAll("[data-wall-preset]").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.wallPreset === app.wallpaperPreset);
      });
      if (document.activeElement !== wallColorHex) wallColorHex.value = app.wallpaperColor;
      wallColorPicker.value = app.wallpaperColor;
      const url = app.wallpaperKey ? A.media.url(app.wallpaperKey) : "";
      wallPreview.innerHTML = url
        ? '<img src="' + esc(url) + '" alt="Ảnh nền hiện tại">'
        : '<span class="wall-preview__empty">' + icon("wallpaper") + "Chưa có ảnh nền</span>";
      wallPreview.classList.toggle("has-image", Boolean(url));
    }
    syncAppearance();

    shellChips.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-shell-choice]");
      if (!btn) return;
      const next = btn.dataset.shellChoice === "classic" ? "classic" : "os";
      if (next === A.settings.get().appearance.shell) return;
      A.settings.setAppearance({ shell: next });
      location.reload();
    });

    modeChips.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-mode-choice]");
      if (!btn) return;
      A.settings.setAppearance({ mode: btn.dataset.modeChoice });
      syncAppearance();
      A.ui.toast(btn.dataset.modeChoice === "light" ? "Giao diện sáng." : "Giao diện tối.", "good");
    });

    wallTypeChips.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-wall-type]");
      if (!btn) return;
      const type = btn.dataset.wallType;
      if (type === "image" && !A.settings.get().appearance.wallpaperKey) {
        A.settings.setAppearance({ wallpaperType: "image" });
        syncAppearance();
        wallFile.click();
        return;
      }
      A.settings.setAppearance({ wallpaperType: type });
      syncAppearance();
    });

    wallPresets.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-wall-preset]");
      if (!btn) return;
      A.settings.setAppearance({ wallpaperType: "gradient", wallpaperPreset: btn.dataset.wallPreset });
      syncAppearance();
    });

    wallColorPicker.addEventListener("input", () => {
      wallColorErr.textContent = "";
      wallColorHex.value = wallColorPicker.value;
      A.settings.setAppearance({ wallpaperType: "solid", wallpaperColor: wallColorPicker.value });
      syncAppearance();
    });

    wallColorHex.addEventListener("input", U.debounce(() => {
      const hex = A.settings.normaliseHex(wallColorHex.value);
      if (!hex) { wallColorErr.textContent = "Mã màu phải dạng #rrggbb."; return; }
      wallColorErr.textContent = "";
      A.settings.setAppearance({ wallpaperType: "solid", wallpaperColor: hex });
      wallColorPicker.value = hex;
    }, 260));

    host.querySelector("#wallUpload").addEventListener("click", () => wallFile.click());
    host.querySelector("#wallClear").addEventListener("click", () => {
      const key = A.settings.get().appearance.wallpaperKey;
      if (key) {
        A.db.deleteAsset(key).catch(() => {});
        A.media.forget(key);
      }
      A.settings.setAppearance({ wallpaperKey: null, wallpaperType: "gradient" });
      syncAppearance();
      A.ui.toast("Đã bỏ ảnh nền.", "good");
    });

    wallFile.addEventListener("change", async () => {
      const file = wallFile.files && wallFile.files[0];
      wallFile.value = "";
      if (!file) return;
      try {
        const previous = A.settings.get().appearance.wallpaperKey;
        const result = await A.db.importImage(file, "wallpaper");
        A.settings.update({ appearance: { wallpaperKey: result.key, wallpaperType: "image" } });
        if (previous) {
          A.db.deleteAsset(previous).catch(() => {});
          A.media.forget(previous);
        }
        syncAppearance();
        A.ui.toast("Đã đặt ảnh nền.", "good");
      } catch (err) {
        A.ui.toast(err.message || "Không xử lý được ảnh.", "bad");
      }
    });

    /* ---------- theme colours ---------- */
    const presets = host.querySelector("#themePresets");
    const accentHex = host.querySelector("#accentHex");
    const bgHex = host.querySelector("#bgHex");
    const accentPicker = host.querySelector("#accentPicker");
    const bgPicker = host.querySelector("#bgPicker");
    const accentErr = host.querySelector('[data-error="accent"]');
    const bgErr = host.querySelector('[data-error="bg"]');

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
        if (errorNode) errorNode.textContent = errorMessage || "Màu phải dạng #rrggbb.";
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

    accentHex.addEventListener("input", U.debounce(() => {
      applyTheme({ accent: accentHex.value, bg: A.settings.get().theme.bg }, accentErr);
    }, 280));
    bgHex.addEventListener("input", U.debounce(() => {
      applyTheme({ accent: A.settings.get().theme.accent, bg: bgHex.value }, bgErr);
    }, 280));

    host.querySelector("#resetTheme").addEventListener("click", () => {
      A.settings.update({ theme: Object.assign({}, A.settings.DEFAULTS.theme) }, { silent: true });
      syncTheme();
      A.ui.toast("Đã trả về màu mặc định.", "good");
    });

    /* ---------- brand ---------- */
    const brandInputs = {
      name: host.querySelector("#brandNameInput"),
      tagline: host.querySelector("#brandTaglineInput"),
      sealLabel: host.querySelector("#sealLabelInput"),
      sealName: host.querySelector("#sealNameInput"),
    };
    const iconPreview = host.querySelector("#iconPreview");
    const iconFile = host.querySelector("#iconFile");

    function syncBrand() {
      const b = A.settings.get().brand;
      brandInputs.name.value = b.name;
      brandInputs.tagline.value = b.tagline;
      brandInputs.sealLabel.value = b.sealLabel;
      brandInputs.sealName.value = b.sealName;
      iconPreview.innerHTML = iconMarkupPreview();
      iconPreview.classList.add("has-image");
      iconPreview.classList.remove("is-empty");
      const aboutMark = host.querySelector("#aboutMark");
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
        },
      }, { silent: true });
      iconPreview.innerHTML = iconMarkupPreview();
      const aboutMark = host.querySelector("#aboutMark");
      if (aboutMark) aboutMark.innerHTML = iconMarkupPreview();
      const aboutName = host.querySelector("#aboutName");
      if (aboutName) aboutName.textContent = A.settings.get().brand.name;
      const aboutTag = host.querySelector("#aboutTag");
      if (aboutTag) aboutTag.textContent = A.settings.get().brand.tagline;
      const aboutBy = host.querySelector("#aboutBy");
      if (aboutBy) {
        const b = A.settings.get().brand;
        aboutBy.textContent = b.sealLabel + " — " + b.sealName;
      }
    }

    const commitBrandDebounced = U.debounce(commitBrand, 260);
    Object.keys(brandInputs).forEach((key) => {
      brandInputs[key].addEventListener("input", commitBrandDebounced);
    });

    host.querySelector("#iconUpload").addEventListener("click", () => iconFile.click());
    host.querySelector("#iconClear").addEventListener("click", () => {
      const b = A.settings.get().brand;
      if (b.iconKey) {
        A.db.deleteAsset(b.iconKey).catch(() => {});
        A.media.forget(b.iconKey);
      }
      A.settings.update({ brand: { iconKey: null } }, { silent: true });
      syncBrand();
      A.ui.toast("Đã bỏ ảnh icon — dùng icon mặc định.", "good");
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

    /* ---------- animevietsub domain ---------- */
    const avsInput = host.querySelector("#avsDomainInput");
    const avsErr = host.querySelector('[data-error="avsDomain"]');
    if (avsInput) avsInput.value = A.settings.get().sources.avsDomain;

    function saveAvsDomain() {
      const raw = avsInput.value.trim();
      const clean = A.settings.normaliseDomain(raw);
      if (!clean) {
        avsErr.textContent = "Miền không hợp lệ. VD: animevietsub.best";
        return "";
      }
      avsErr.textContent = "";
      A.settings.update({ sources: { avsDomain: clean } }, { silent: true });
      avsInput.value = clean;
      A.ui.toast("Đã lưu miền " + clean + ".", "good");
      return clean;
    }

    host.querySelector("#avsSave").addEventListener("click", saveAvsDomain);
    avsInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") { event.preventDefault(); saveAvsDomain(); }
    });
    host.querySelector("#avsRewrite").addEventListener("click", async () => {
      const clean = saveAvsDomain();
      if (!clean) return;
      const btn = host.querySelector("#avsRewrite");
      btn.disabled = true;
      try {
        const changed = await A.state.rewriteWatchHosts(clean);
        A.ui.toast(changed
          ? "Đã đổi miền cho " + changed + " link sang " + clean + "."
          : "Không có link animevietsub nào cần đổi.", changed ? "good" : undefined);
        if (A.shell) A.shell.refreshAll(true);
      } catch (err) {
        A.ui.toast(err.message || "Không đổi được link.", "bad");
      } finally {
        btn.disabled = false;
      }
    });

    /* ---------- profile shortcuts ---------- */
    host.querySelector("#settingsOpenBio").addEventListener("click", () => {
      if (A.shell) A.shell.openApp("bio");
    });
    host.querySelector("#settingsEditProfile").addEventListener("click", () => {
      if (A.bioApp) A.bioApp.openEditor();
    });

    /* ---------- storage meters ---------- */
    const meters = host.querySelector("#storageMeters");
    A.db.allAssets().then(async (assets) => {
      let imageBytes = 0;
      let posters = 0;
      let banners = 0;
      let notes = 0;
      assets.forEach((a) => {
        if (a.kind === "note") { notes += 1; return; }
        imageBytes += a.size || (a.blob && a.blob.size) || 0;
        if (a.kind === "banner") banners += 1;
        else if (a.kind === "poster") posters += 1;
      });
      const est = await A.db.estimate();
      const quota = est && est.quota ? est.quota : 0;
      const usage = est && est.usage ? est.usage : imageBytes;
      const pct = quota ? Math.min(100, (usage / quota) * 100) : 0;
      const imageCount = assets.length - notes;
      meters.innerHTML =
        '<div class="meter"><div class="meter__top"><span>Đã dùng</span><b>' + U.bytes(usage) +
          (quota ? " / " + U.bytes(quota) : "") + "</b></div>" +
          '<div class="bar"><div class="bar__fill" style="width:' + Math.max(0.6, pct).toFixed(2) + '%"></div></div></div>' +
        '<div class="meter"><div class="meter__top"><span>Hình ảnh</span><b>' + U.bytes(imageBytes) + "</b></div>" +
          '<div class="bar"><div class="bar__fill" style="width:' + (usage ? Math.max(0.6, (imageBytes / usage) * 100).toFixed(2) : 0.6) + '%"></div></div></div>' +
        '<div class="meter__top" style="margin-top:2px"><span>' + posters + " poster · " + banners + " banner · " +
          imageCount + " tệp ảnh · " + notes + " ghi chú</span><b></b></div>";
    }).catch((err) => {
      meters.innerHTML = '<p class="field__hint">Không đọc được thống kê dung lượng: ' + esc(err.message) + "</p>";
    });

    /* ---------- export ---------- */
    host.querySelector("#exportBtn").addEventListener("click", async (event) => {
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

    /* ---------- import ---------- */
    const importFile = host.querySelector("#importFile");
    host.querySelector("#importBtn").addEventListener("click", () => importFile.click());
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
        A.ui.toast("Đã phục hồi " + result.anime + " anime, " + result.assets + " ảnh và " + (result.notes || 0) + " ghi chú.", "good");
        if (A.shell) A.shell.refreshAll(true);
        else render();
      } catch (err) {
        A.ui.toast(err.message || "Không phục hồi được dữ liệu.", "bad");
      }
    });

    /* ---------- wipe ---------- */
    host.querySelector("#wipeBtn").addEventListener("click", async () => {
      const ok = await A.ui.confirm({
        title: "Xoá toàn bộ archive?",
        messageHtml: "Toàn bộ <b>" + A.state.stats().total + "</b> anime cùng poster, banner và ghi chú sẽ bị xoá khỏi thiết bị này. " +
          "Hành động này không thể hoàn tác.",
        confirmLabel: "Xoá tất cả",
        danger: true,
      });
      if (!ok) return;
      try {
        await A.state.clearAll();
        const notes = await A.db.allNotes();
        for (const n of notes) await A.db.deleteNote(n.key);
        A.ui.toast("Archive đã được làm trống.", "good");
        if (A.shell) A.shell.refreshAll(true);
        else render();
      } catch (err) {
        A.ui.toast(err.message || "Không xoá được dữ liệu.", "bad");
      }
    });
  }

  function mount(hostEl) {
    host = hostEl;
    mounted = true;
    render();
  }

  function unmount() { mounted = false; }

  A.settingsApp = { mount, unmount, render };
})(window.Archive = window.Archive || {});
