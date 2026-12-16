/* Archive OS — Bio app: profile page + crop editor
   Ported from archive-web/assets/js/pages.js (profile + openProfileEditor). */
(function (A) {
  "use strict";

  const U = A.util;
  const esc = U.esc;
  const icon = A.ui.icon;

  let host = null;
  let mounted = false;

  /* ---------------- profile page ---------------- */

  function render() {
    if (!mounted || !host) return;
    const s = A.settings.get();
    const p = s.profile;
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

    host.innerHTML =
      '<div class="view__inner"><div class="profile">' +
        '<div class="profile__banner' + (cover ? " has-cover" : "") + '" style="' + A.settings.bannerStyle(p) + '">' +
          (cover ? '<img class="profile__cover" src="' + esc(cover) + '" alt="">' : "") +
          '<button type="button" class="btn btn--sm btn--ghost profile__cover-btn" data-bio="edit">' +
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
            '<button type="button" class="btn btn--primary" data-bio="edit">' + icon("edit") + "Chỉnh sửa profile</button>" +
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
              "<div><b>" + U.formatNumber(stats.total) + "</b><span>anime</span></div>" +
              "<div><b>" + U.formatNumber(stats.completed) + "</b><span>hoàn thành</span></div>" +
              "<div><b>" + U.formatNumber(stats.favorites) + "</b><span>yêu thích</span></div>" +
            "</div>" +
            (p.joined ? '<p class="profile__joined">Thành lập ' + esc(p.joined) + "</p>" : "") +
          "</section>" +

          '<section class="panel profile__card">' +
            '<h2 class="profile__card-title">Liên kết</h2>' +
            '<div class="profile__links">' + linkHtml + "</div>" +
          "</section>" +
        "</div>" +
      "</div></div>";

    host.querySelectorAll('[data-bio="edit"]').forEach((btn) => {
      btn.addEventListener("click", openEditor);
    });
  }

  /* ---------------- profile editor ---------------- */

  function openEditor() {
    const settings = A.settings.get();
    const p = JSON.parse(JSON.stringify(settings.profile));
    const links = (p.links || []).map((link) => ({ label: link.label || "", url: link.url || "" }));
    let draftAvatar = p.avatarKey || null;
    let draftBanner = p.bannerKey || null;
    const draftCrop = {
      x: Number(p.bannerFocusX) || 50,
      y: Number(p.bannerFocusY) || 40,
      zoom: Number(p.bannerZoom) || 100,
      height: Number(p.bannerHeight) || 200,
    };
    const sessionKeys = new Set();
    let busy = false;
    let saved = false;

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
        '<div class="msheet__head">' +
          '<div class="msheet__titles">' +
            '<h2 class="msheet__title">Chỉnh sửa profile</h2>' +
            '<p class="msheet__sub">Thông tin này chỉ lưu trên máy bạn.</p>' +
          "</div>" +
          '<button type="button" class="icon-btn msheet__close" data-close aria-label="Đóng">' + icon("close") + "</button>" +
        "</div>" +
        '<div class="msheet__body"><div class="profile-form">' +
          '<div class="banner-drop' + (draftBanner ? " has-image" : "") + '" data-banner-drop role="group" tabindex="0" ' +
            'aria-label="Ảnh bìa — kéo để căn, lăn chuột để phóng">' +
            '<div class="banner-drop__inner" id="bannerInner">' + bannerPreview() + "</div>" +
            '<button type="button" class="banner-drop__hint" id="bannerPick">' + icon("image") + "Đổi ảnh bìa</button>" +
          "</div>" +
          '<div class="banner-drop__bar">' +
            '<span class="field__hint">Kéo ảnh trong khung để căn, lăn chuột để phóng, Shift + lăn để đổi chiều cao. Bàn phím: mũi tên để dịch, +/- để phóng.</span>' +
            '<button type="button" class="btn btn--sm btn--ghost" id="cropReset">Căn lại</button>' +
            '<button type="button" class="btn btn--sm btn--ghost" id="bannerClear">Bỏ ảnh bìa</button>' +
            '<input type="file" id="bannerFile" accept="image/*" hidden />' +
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
        '<div class="msheet__foot">' +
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

    function syncCrop() {
      bannerDrop.classList.toggle("has-image", !!draftBanner);
      bannerDrop.style.height = draftCrop.height + "px";
      const img = bannerInner.querySelector("img");
      if (img) {
        img.style.objectPosition = draftCrop.x + "% " + draftCrop.y + "%";
        img.style.transform = "scale(" + draftCrop.zoom / 100 + ")";
      }
    }

    /* The frame is the whole control — drag to pan, wheel to zoom. The stored
       crop is just three numbers, so anything that changes them ends here. */
    function clampCrop() {
      draftCrop.x = Math.round(Math.min(100, Math.max(0, draftCrop.x)));
      draftCrop.y = Math.round(Math.min(100, Math.max(0, draftCrop.y)));
      draftCrop.zoom = Math.round(Math.min(220, Math.max(100, draftCrop.zoom)));
      draftCrop.height = Math.round(Math.min(340, Math.max(140, draftCrop.height)) / 10) * 10;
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
    bannerDrop.addEventListener("lostpointercapture", endBannerDrag);

    /* Wheel zooms, Shift+wheel changes how tall the cover band is. */
    bannerDrop.addEventListener("wheel", (event) => {
      if (!draftBanner) return;
      event.preventDefault();
      if (event.shiftKey) {
        draftCrop.height -= Math.sign(event.deltaY) * 10;
      } else {
        draftCrop.zoom -= Math.sign(event.deltaY) * 5;
      }
      clampCrop();
    }, { passive: false });

    /* Keyboard keeps the same control reachable without a pointer. */
    bannerDrop.addEventListener("keydown", (event) => {
      if (!draftBanner) return;
      const step = event.shiftKey ? 8 : 2;
      let handled = true;
      switch (event.key) {
        case "ArrowLeft": draftCrop.x += step; break;
        case "ArrowRight": draftCrop.x -= step; break;
        case "ArrowUp": draftCrop.y += step; break;
        case "ArrowDown": draftCrop.y -= step; break;
        case "+":
        case "=": draftCrop.zoom += 4; break;
        case "-":
        case "_": draftCrop.zoom -= 4; break;
        case "Home": draftCrop.x = 50; draftCrop.y = 40; draftCrop.zoom = 100; break;
        default: handled = false;
      }
      if (!handled) return;
      event.preventDefault();
      clampCrop();
    });

    panel.querySelector("#cropReset").addEventListener("click", () => {
      draftCrop.x = 50;
      draftCrop.y = 40;
      draftCrop.zoom = 100;
      clampCrop();
      bannerDrop.focus({ preventScroll: true });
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

    panel.querySelector("[data-banner-drop]").addEventListener("click", (event) => {
      if (!draftBanner && !event.target.closest("#bannerPick")) bannerFile.click();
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
      if (A.shell) A.shell.refresh();
    });
  }

  function toolsHtml() {
    return '<button class="tb-btn" id="bioEditBtn" title="Chỉnh sửa profile" aria-label="Chỉnh sửa profile">' +
      icon("edit") + "<span>Chỉnh sửa</span></button>";
  }

  function wireTools(tools) {
    const btn = tools.querySelector("#bioEditBtn");
    if (btn) btn.addEventListener("click", openEditor);
  }

  function mount(hostEl) {
    host = hostEl;
    mounted = true;
    render();
  }

  function unmount() { mounted = false; }

  A.bioApp = { mount, unmount, render, openEditor, toolsHtml, wireTools };
})(window.Archive = window.Archive || {});
