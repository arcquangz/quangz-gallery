/* Archive — add / edit anime modal */
(function (A) {
  "use strict";

  const U = A.util;
  const esc = U.esc;
  const icon = A.ui.icon;

  const SEASON_OPTIONS = [
    ["", "—"],
    ["winter", "Winter"],
    ["spring", "Spring"],
    ["summer", "Summer"],
    ["fall", "Fall"],
  ];

  /* Extra labels that ride alongside the season — season itself stays the four broadcast seasons. */
  const TAG_OPTIONS = [
    "Movie", "Special", "OVA", "ONA", "Recap",
    "SS2", "SS3", "Final Season", "Side Story", "Spin-off",
  ];

  function seasonOptions(current) {
    return SEASON_OPTIONS.map(([value, label]) =>
      '<option value="' + value + '"' + (current === value ? " selected" : "") + ">" + label + "</option>"
    ).join("");
  }

  function tagChips(selected) {
    return TAG_OPTIONS.map((tag) =>
      '<button type="button" class="chip chip--tag' + (selected.indexOf(tag) !== -1 ? " is-active" : "") +
        '" data-tag="' + tag + '">' + tag + "</button>"
    ).join("");
  }

  function statusChips(current) {
    return A.state.STATUSES.map((s) =>
      '<button type="button" class="chip' + (current === s ? " is-active" : "") + '" data-status="' + s + '">' +
        esc(U.statusLabel(s)) + "</button>"
    ).join("");
  }

  function dropMarkup(kind, key) {
    const url = A.media.url(key);
    const isBanner = kind === "banner";
    return (
      '<div class="drop drop--' + kind + (url ? " has-image" : "") + '" data-drop="' + kind + '" tabindex="0" role="button" ' +
        'aria-label="' + (isBanner ? "Chọn ảnh banner" : "Chọn ảnh poster") + '">' +
        (url ? '<img class="drop__img" src="' + esc(url) + '" alt="">' : "") +
        '<span class="drop__badge">' + (isBanner ? "Wide Banner" : "Poster") + "</span>" +
        icon("image", "drop__icon") +
        '<span class="drop__label">' + (url ? "Nhấn để thay ảnh" : "Chọn hoặc kéo ảnh vào") + "</span>" +
        '<span class="drop__hint">JPG · PNG · WEBP</span>' +
        '<div class="drop__tools">' +
          '<button type="button" class="btn btn--sm btn--soft" data-pick="' + kind + '">' + icon("upload") + "Thay</button>" +
          '<button type="button" class="btn btn--sm btn--danger" data-clear-image="' + kind + '">' + icon("trash") + "Bỏ</button>" +
        "</div>" +
      "</div>"
    );
  }

  function openEditor(anime, handlers) {
    const isEdit = Boolean(anime && anime.id);
    const draft = {
      posterKey: anime ? anime.posterKey : null,
      posterThumbKey: anime ? anime.posterThumbKey : null,
      bannerKey: anime ? anime.bannerKey : null,
    };
    const sessionKeys = new Set();
    let saved = false;
    let busy = false;

    const genres = Array.isArray(anime && anime.genres) ? anime.genres.slice() : [];
    let rating = anime && typeof anime.rating === "number" ? anime.rating : null;

    const html =
      '<div class="modal__head">' +
        '<div class="modal__titles">' +
          '<h2 class="modal__title">' + (isEdit ? "Chỉnh sửa anime" : "Thêm vào archive") + "</h2>" +
          '<p class="modal__sub">' + (isEdit ? esc(anime.title) : "Một câu chuyện mới cho bộ sưu tập của bạn.") + "</p>" +
        "</div>" +
        '<button type="button" class="icon-btn modal__close" data-close aria-label="Đóng">' + icon("close") + "</button>" +
      "</div>" +
      '<div class="modal__body modal__body--flush">' +
        '<div class="editor">' +
          '<div class="editor__media">' +
            dropMarkup("poster", draft.posterKey) +
            dropMarkup("banner", draft.bannerKey) +
            '<p class="field__hint">Ảnh được lưu cục bộ trong IndexedDB của trình duyệt. Poster dùng tỉ lệ 2:3, banner tỉ lệ ngang 16:7.</p>' +
          "</div>" +
          '<form class="editor__form" id="animeForm" novalidate>' +
            '<div class="field">' +
              '<label class="field__label" for="f-title">Tên anime <b>*</b></label>' +
              '<input class="input" id="f-title" name="title" maxlength="200" placeholder="Ví dụ: Người Tình Mùa Hạ" ' +
                'value="' + esc(anime ? anime.title : "") + '" data-autofocus />' +
              '<div class="field__error" data-error="title"></div>' +
            "</div>" +
            '<div class="field">' +
              '<label class="field__label" for="f-alt">Tên khác</label>' +
              '<input class="input" id="f-alt" name="altTitle" maxlength="200" placeholder="Tên tiếng Nhật, romaji, vietsub…" ' +
                'value="' + esc(anime ? anime.altTitle : "") + '" />' +
            "</div>" +
            '<div class="form-row form-row--3">' +
              '<div class="field">' +
                '<label class="field__label" for="f-year">Năm phát hành</label>' +
                '<input class="input" id="f-year" name="releaseYear" inputmode="numeric" maxlength="4" placeholder="2026" ' +
                  'value="' + esc(anime && anime.releaseYear ? anime.releaseYear : "") + '" />' +
                '<div class="field__error" data-error="releaseYear"></div>' +
              "</div>" +
              '<div class="field">' +
                '<label class="field__label" for="f-season">Mùa phát sóng</label>' +
                '<select class="select" id="f-season" name="season">' + seasonOptions(anime ? anime.season : "") + "</select>" +
                '<p class="field__hint">Chỉ 4 mùa chiếu. Nhãn Movie / Recap / SS2… chọn ở ô bên dưới.</p>' +
              "</div>" +
              '<div class="field">' +
                '<label class="field__label" for="f-total">Tổng số tập</label>' +
                '<input class="input" id="f-total" name="totalEpisodes" inputmode="numeric" placeholder="12" ' +
                  'value="' + esc(anime && anime.totalEpisodes ? anime.totalEpisodes : "") + '" />' +
              "</div>" +
            "</div>" +
            '<div class="form-row form-row--2">' +
              '<div class="field">' +
                '<label class="field__label" for="f-part">Số phần</label>' +
                '<input class="input" id="f-part" name="partNumber" inputmode="numeric" maxlength="2" placeholder="1" ' +
                  'value="' + (anime && anime.partNumber ? anime.partNumber : 1) + '" />' +
                '<p class="field__hint">Chỉ là con số để sắp thứ tự: 1, 2, 3…</p>' +
              "</div>" +
              '<div class="field">' +
                '<label class="field__label" for="f-series">Tên bộ / Album (gom các phần)</label>' +
                '<input class="input" id="f-series" name="seriesTitle" maxlength="200" placeholder="Để trống sẽ dùng tên anime" ' +
                  'value="' + esc(anime && anime.seriesTitle && anime.seriesTitle !== anime.title ? anime.seriesTitle : "") + '" />' +
                '<p class="field__hint">Khoá gom nhóm. Các mục dùng <b>cùng một tên bộ</b> sẽ nằm chung một album — Phần 1, Phần 2, Movie, Special đều gom được. Để trống thì lấy tên anime.</p>' +
              "</div>" +
            "</div>" +
            '<div class="field">' +
              '<div class="field__row"><span class="field__label">Nhãn bổ sung</span>' +
                '<span class="field__hint" id="tagCount"></span></div>' +
              '<div class="chips chips--tags" id="tagChips">' + tagChips(anime && Array.isArray(anime.extraTags) ? anime.extraTags : []) + "</div>" +
              '<div class="tag-custom">' +
                '<input class="input" id="f-extraTag" maxlength="24" placeholder="Nhãn khác — gõ rồi Enter (VD: P1, Remaster…)" />' +
                '<button type="button" class="btn btn--sm btn--ghost" id="addTag">' + icon("plus") + "Thêm</button>" +
              "</div>" +
              '<p class="field__hint">Dùng cho Movie, Special, OVA, Recap, SS2… — mùa chiếu vẫn giữ đúng 4 mùa bên trên.</p>' +
            "</div>" +
            '<div class="field">' +
              '<label class="field__label" for="f-watch">Link xem (tùy chọn)</label>' +
              '<input class="input" id="f-watch" name="watchUrl" maxlength="500" placeholder="https://…" ' +
                'value="' + esc(anime ? anime.watchUrl : "") + '" />' +
              '<div class="field__error" data-error="watchUrl"></div>' +
            "</div>" +
            '<div class="field">' +
              '<span class="field__label">Trạng thái</span>' +
              '<div class="chips" id="statusChips">' + statusChips(anime ? anime.status : "plan") + "</div>" +
            "</div>" +
            '<div class="form-row form-row--2">' +
              '<div class="field">' +
                '<label class="field__label" for="f-current">Đang xem đến tập</label>' +
                '<input class="input" id="f-current" name="currentEpisode" inputmode="numeric" placeholder="0" ' +
                  'value="' + esc(anime && anime.currentEpisode ? anime.currentEpisode : 0) + '" />' +
              "</div>" +
              '<div class="field">' +
                '<label class="field__label" for="f-rating">Đánh giá cá nhân</label>' +
                '<div class="range-row">' +
                  '<input type="range" id="f-rating" min="0" max="10" step="0.5" value="' + (rating == null ? 0 : rating) + '" />' +
                  '<output id="ratingOut">' + (rating == null ? "—" : rating.toFixed(1)) + "</output>" +
                "</div>" +
              "</div>" +
            "</div>" +
            '<div class="field">' +
              '<label class="field__label" for="f-genres">Thể loại</label>' +
              '<div class="genre-box" id="genreBox">' +
                '<input id="f-genres" type="text" placeholder="Nhập thể loại rồi Enter…" aria-label="Thêm thể loại" />' +
              "</div>" +
            "</div>" +
            '<div class="field">' +
              '<label class="field__label" for="f-synopsis">Tóm tắt</label>' +
              '<textarea class="textarea" id="f-synopsis" name="synopsis" rows="3" placeholder="Cốt truyện, cảm nhận ban đầu…">' +
                esc(anime ? anime.synopsis : "") + "</textarea>" +
            "</div>" +
            '<div class="field">' +
              '<label class="field__label" for="f-notes">Ghi chú cá nhân</label>' +
              '<textarea class="textarea" id="f-notes" name="notes" rows="3" placeholder="Ấn tượng, nhân vật yêu thích, cảnh nhớ mãi…">' +
                esc(anime ? anime.notes : "") + "</textarea>" +
            "</div>" +
            '<div class="inline-toggle">' +
              '<span class="field__label">' + icon("heart") + " Yêu thích</span>" +
              '<label class="toggle"><input type="checkbox" id="f-fav"' + (anime && anime.isFavorite ? " checked" : "") + ' />' +
                '<span class="toggle__track"></span></label>' +
            "</div>" +
          "</form>" +
        "</div>" +
      "</div>" +
      '<div class="modal__foot">' +
        (isEdit ? '<button type="button" class="btn btn--danger" id="deleteBtn">' + icon("trash") + "Xoá</button>" : "") +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn btn--ghost" data-close>Huỷ</button>' +
        '<button type="button" class="btn btn--primary" id="saveBtn">' + icon("check") +
          (isEdit ? "Lưu thay đổi" : "Thêm vào archive") + "</button>" +
      "</div>";

    const dialog = A.ui.modal({
      size: "wide",
      html,
      dismissable: false,
      onClose: () => {
        document.removeEventListener("paste", onPaste);
        if (!saved) {
          sessionKeys.forEach((key) => {
            A.db.deleteAsset(key).catch(() => {});
            A.media.forget(key);
          });
        }
        if (typeof handlers.onClose === "function") handlers.onClose();
      },
    });

    const panel = dialog.panel;
    const form = panel.querySelector("#animeForm");

    if (handlers.prefill && !isEdit) {
      const seriesInput = panel.querySelector("#f-series");
      if (seriesInput && handlers.prefill.seriesTitle) seriesInput.value = handlers.prefill.seriesTitle;
      const partInput = panel.querySelector("#f-part");
      if (partInput && handlers.prefill.partNumber) partInput.value = String(handlers.prefill.partNumber);
    }

    const saveBtn = panel.querySelector("#saveBtn");
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";
    fileInput.style.display = "none";
    panel.appendChild(fileInput);

    /* ---------- images ---------- */

    let activeKind = "poster";

    function dropEl(kind) { return panel.querySelector('[data-drop="' + kind + '"]'); }

    function setDropBusy(kind, isBusy) {
      const el = dropEl(kind);
      if (!el) return;
      el.style.opacity = isBusy ? "0.6" : "";
      el.style.pointerEvents = isBusy ? "none" : "";
    }

    function refreshDrop(kind) {
      const el = dropEl(kind);
      if (!el) return;
      const key = kind === "poster" ? draft.posterKey : draft.bannerKey;
      const fresh = U.el(dropMarkup(kind, key));
      el.replaceWith(fresh);
      wireDrop(kind);
      setDropBusy(kind, false);
    }

    async function handleFile(kind, file) {
      if (!file || busy) return;
      busy = true;
      setDropBusy(kind, true);
      try {
        const result = await A.db.importImage(file, kind);
        sessionKeys.add(result.key);
        if (result.thumbKey) sessionKeys.add(result.thumbKey);

        if (kind === "poster") {
          const previous = [draft.posterKey, draft.posterThumbKey];
          draft.posterKey = result.key;
          draft.posterThumbKey = result.thumbKey;
          previous.forEach((key) => {
            if (key && sessionKeys.has(key)) {
              sessionKeys.delete(key);
              A.db.deleteAsset(key).catch(() => {});
              A.media.forget(key);
            }
          });
        } else {
          const previous = draft.bannerKey;
          draft.bannerKey = result.key;
          if (previous && sessionKeys.has(previous)) {
            sessionKeys.delete(previous);
            A.db.deleteAsset(previous).catch(() => {});
            A.media.forget(previous);
          }
        }
        refreshDrop(kind);
        A.ui.toast(kind === "banner" ? "Đã cập nhật banner." : "Đã cập nhật poster.", "good");
      } catch (err) {
        A.ui.toast(err.message || "Không thể xử lý ảnh.", "bad");
        setDropBusy(kind, false);
      } finally {
        busy = false;
      }
    }

    function wireDrop(kind) {
      const el = dropEl(kind);
      if (!el) return;
      el.addEventListener("click", (event) => {
        if (event.target.closest("[data-clear-image]")) return;
        if (event.target.closest("[data-pick]")) return;
        activeKind = kind;
        fileInput.dataset.kind = kind;
        fileInput.value = "";
        fileInput.click();
      });
      el.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          activeKind = kind;
          fileInput.dataset.kind = kind;
          fileInput.value = "";
          fileInput.click();
        }
      });
      el.querySelector("[data-pick]").addEventListener("click", (event) => {
        event.stopPropagation();
        activeKind = kind;
        fileInput.dataset.kind = kind;
        fileInput.value = "";
        fileInput.click();
      });
      el.querySelector("[data-clear-image]").addEventListener("click", (event) => {
        event.stopPropagation();
        clearImage(kind);
      });
      el.addEventListener("dragover", (event) => {
        event.preventDefault();
        el.classList.add("is-over");
      });
      el.addEventListener("dragleave", () => el.classList.remove("is-over"));
      el.addEventListener("drop", (event) => {
        event.preventDefault();
        el.classList.remove("is-over");
        const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
        if (file) handleFile(kind, file);
      });
    }

    function clearImage(kind) {
      if (kind === "poster") {
        const keys = [draft.posterKey, draft.posterThumbKey];
        draft.posterKey = null;
        draft.posterThumbKey = null;
        keys.forEach((key) => {
          if (key && sessionKeys.has(key)) {
            sessionKeys.delete(key);
            A.db.deleteAsset(key).catch(() => {});
            A.media.forget(key);
          }
        });
      } else {
        const key = draft.bannerKey;
        draft.bannerKey = null;
        if (key && sessionKeys.has(key)) {
          sessionKeys.delete(key);
          A.db.deleteAsset(key).catch(() => {});
          A.media.forget(key);
        }
      }
      refreshDrop(kind);
    }

    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      const kind = fileInput.dataset.kind || activeKind;
      if (file) handleFile(kind, file);
    });

    wireDrop("poster");
    wireDrop("banner");

    /* paste an image straight into the editor */
    function onPaste(event) {
      const items = event.clipboardData && event.clipboardData.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        if (items[i].type && items[i].type.indexOf("image/") === 0) {
          const file = items[i].getAsFile();
          if (file) {
            event.preventDefault();
            handleFile(draft.posterKey ? "banner" : "poster", file);
            return;
          }
        }
      }
    }
    document.addEventListener("paste", onPaste);

    /* ---------- genres ---------- */

    const genreBox = panel.querySelector("#genreBox");
    const genreInput = panel.querySelector("#f-genres");

    function renderGenres() {
      genreBox.querySelectorAll(".genre-box__tag").forEach((n) => n.remove());
      genres.forEach((genre, index) => {
        const tag = U.el('<span class="genre-box__tag">' + esc(genre) +
          '<button type="button" aria-label="Xoá thể loại">' + icon("close") + "</button></span>");
        tag.querySelector("button").addEventListener("click", () => {
          genres.splice(index, 1);
          renderGenres();
        });
        genreBox.insertBefore(tag, genreInput);
      });
    }

    function addGenre(raw) {
      const value = String(raw || "").trim().replace(/\s+/g, " ").slice(0, 40);
      if (!value) return;
      if (genres.length >= 20) {
        A.ui.toast("Tối đa 20 thể loại.", "bad");
        return;
      }
      if (genres.some((g) => g.toLowerCase() === value.toLowerCase())) return;
      genres.push(value);
      renderGenres();
    }

    genreInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === "," || event.key === ";") {
        event.preventDefault();
        addGenre(genreInput.value);
        genreInput.value = "";
      } else if (event.key === "Backspace" && !genreInput.value && genres.length) {
        genres.pop();
        renderGenres();
      }
    });
    genreInput.addEventListener("blur", () => {
      if (genreInput.value.trim()) {
        addGenre(genreInput.value);
        genreInput.value = "";
      }
    });
    genreBox.addEventListener("click", (event) => {
      if (event.target === genreBox) genreInput.focus();
    });
    renderGenres();

    /* ---------- rating ---------- */

    const slider = panel.querySelector("#f-rating");
    const ratingOut = panel.querySelector("#ratingOut");

    function paintSlider() {
      const pct = (Number(slider.value) / 10) * 100;
      slider.style.setProperty("--pct", pct + "%");
    }

    slider.addEventListener("input", () => {
      rating = Number(slider.value);
      ratingOut.textContent = rating.toFixed(1);
      paintSlider();
    });
    ratingOut.addEventListener("click", () => {
      rating = null;
      slider.value = "0";
      ratingOut.textContent = "—";
      paintSlider();
    });
    ratingOut.style.cursor = "pointer";
    ratingOut.title = "Nhấn để bỏ điểm";
    paintSlider();

    /* ---------- status chips ---------- */

    let status = anime ? anime.status : "plan";
    const statusWrap = panel.querySelector("#statusChips");
    statusWrap.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-status]");
      if (!btn) return;
      status = btn.dataset.status;
      statusWrap.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c === btn));
    });

    /* ---------- extra tags (Movie / Special / SS2 …) ---------- */

    const tags = Array.isArray(anime && anime.extraTags) ? anime.extraTags.slice() : [];
    const tagWrap = panel.querySelector("#tagChips");
    const tagCount = panel.querySelector("#tagCount");
    const tagInput = panel.querySelector("#f-extraTag");

    function renderTags() {
      const known = TAG_OPTIONS.slice();
      tags.forEach((tag) => { if (known.indexOf(tag) === -1) known.push(tag); });
      tagWrap.innerHTML = known.map((tag) =>
        '<button type="button" class="chip chip--tag' + (tags.indexOf(tag) !== -1 ? " is-active" : "") +
          '" data-tag="' + esc(tag) + '">' + esc(tag) + "</button>"
      ).join("");
      tagCount.textContent = tags.length ? tags.length + "/6 nhãn" : "";
    }

    function toggleTag(tag) {
      const index = tags.indexOf(tag);
      if (index !== -1) tags.splice(index, 1);
      else if (tags.length >= 6) { A.ui.toast("Tối đa 6 nhãn.", "bad"); return; }
      else tags.push(tag);
      renderTags();
    }

    function addCustomTag(raw) {
      const value = String(raw || "").trim().replace(/\s+/g, " ").slice(0, 24);
      if (!value) return;
      const existing = tags.find((t) => t.toLowerCase() === value.toLowerCase());
      if (existing) return;
      if (tags.length >= 6) { A.ui.toast("Tối đa 6 nhãn.", "bad"); return; }
      tags.push(value);
      renderTags();
    }

    tagWrap.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-tag]");
      if (btn) toggleTag(btn.dataset.tag);
    });
    panel.querySelector("#addTag").addEventListener("click", () => {
      addCustomTag(tagInput.value);
      tagInput.value = "";
    });
    tagInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        event.stopPropagation();
        addCustomTag(tagInput.value);
        tagInput.value = "";
      }
    });
    renderTags();

    /* ---------- errors ---------- */

    function setFieldError(name, message) {
      const holder = panel.querySelector('[data-error="' + name + '"]');
      if (holder) holder.textContent = message || "";
      const input = panel.querySelector('[name="' + name + '"]');
      if (input) input.classList.toggle("is-invalid", Boolean(message));
    }

    function clearErrors() {
      panel.querySelectorAll("[data-error]").forEach((n) => { n.textContent = ""; });
      panel.querySelectorAll(".is-invalid").forEach((n) => n.classList.remove("is-invalid"));
    }

    /* ---------- submit ---------- */

    function collect() {
      return {
        title: panel.querySelector("#f-title").value,
        altTitle: panel.querySelector("#f-alt").value,
        synopsis: panel.querySelector("#f-synopsis").value,
        notes: panel.querySelector("#f-notes").value,
        releaseYear: panel.querySelector("#f-year").value,
        season: panel.querySelector("#f-season").value,
        partNumber: panel.querySelector("#f-part").value,
        seriesTitle: panel.querySelector("#f-series").value,
        watchUrl: panel.querySelector("#f-watch").value,
        totalEpisodes: panel.querySelector("#f-total").value,
        currentEpisode: panel.querySelector("#f-current").value,
        status,
        rating,
        genres: genres.slice(),
        extraTags: tags.slice(),
        isFavorite: panel.querySelector("#f-fav").checked,
        posterKey: draft.posterKey,
        posterThumbKey: draft.posterThumbKey,
        bannerKey: draft.bannerKey,
      };
    }

    async function submit() {
      clearErrors();
      if (busy) { A.ui.toast("Đang xử lý ảnh, chờ một chút…", "bad"); return; }
      saveBtn.disabled = true;
      try {
        const payload = collect();
        const result = isEdit ? await A.state.update(anime.id, payload) : await A.state.create(payload);
        if (!result.ok) {
          Object.keys(result.errors).forEach((key) => setFieldError(key, result.errors[key]));
          const first = panel.querySelector(".is-invalid");
          if (first) first.focus();
          A.ui.toast("Vui lòng kiểm tra lại thông tin.", "bad");
          return;
        }
        saved = true;
        document.removeEventListener("paste", onPaste);
        A.ui.toast(isEdit ? "Đã lưu thay đổi." : "Đã thêm vào archive.", "good");
        dialog.close();
        if (typeof handlers.onSaved === "function") {
          handlers.onSaved(isEdit ? "update" : "create", result.anime);
        }
      } catch (err) {
        A.ui.toast(err.message || "Không lưu được anime.", "bad");
      } finally {
        saveBtn.disabled = false;
      }
    }

    saveBtn.addEventListener("click", submit);
    form.addEventListener("submit", (event) => { event.preventDefault(); submit(); });

    /* The heart toggle is the last field in the body; without this the browser
       scrolls the focused checkbox into view and the form snaps upward. */
    const favInput = panel.querySelector("#f-fav");
    const modalBody = panel.querySelector(".modal__body");
    if (favInput && modalBody) {
      const keepBody = () => {
        const top = modalBody.scrollTop;
        favInput.focus({ preventScroll: true });
        requestAnimationFrame(() => { modalBody.scrollTop = top; });
      };
      favInput.addEventListener("click", keepBody);
      favInput.closest(".toggle").addEventListener("click", keepBody);
    }

    const deleteBtn = panel.querySelector("#deleteBtn");
    if (deleteBtn) {
      deleteBtn.addEventListener("click", async () => {
        const ok = await A.ui.confirm({
          title: "Xoá khỏi archive?",
          messageHtml: 'Toàn bộ thông tin và hình ảnh của <span class="confirm__name">' +
            esc(anime.title) + "</span> sẽ bị xoá khỏi thiết bị này.",
          confirmLabel: "Xoá vĩnh viễn",
          danger: true,
        });
        if (!ok) return;
        saved = true;
        document.removeEventListener("paste", onPaste);
        await A.state.remove(anime.id);
        sessionKeys.forEach((key) => {
          A.db.deleteAsset(key).catch(() => {});
          A.media.forget(key);
        });
        sessionKeys.clear();
        A.ui.toast("Đã xoá khỏi archive.", "good");
        dialog.close();
        if (typeof handlers.onDelete === "function") handlers.onDelete(anime);
      });
    }

    form.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.target.tagName !== "TEXTAREA" && event.target.tagName !== "BUTTON") {
        if (event.target === genreInput) return;
        event.preventDefault();
        submit();
      }
    });

    return dialog;
  }

  A.editor = { open: openEditor };
})(window.Archive = window.Archive || {});
