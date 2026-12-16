/* Archive OS — Note app: notes live in the same IndexedDB (assets store, kind:"note") */
(function (A) {
  "use strict";

  const U = A.util;
  const esc = U.esc;
  const icon = A.ui.icon;

  let host = null;
  let mounted = false;
  let notes = [];
  let activeKey = null;
  let search = "";
  let saveTimer = 0;
  let saving = false;

  function snippet(note) {
    const text = String(note.text || "").replace(/\s+/g, " ").trim();
    if (!text) return "Chưa có nội dung";
    return text.slice(0, 90);
  }

  function displayTitle(note) {
    const t = String(note.title || "").trim();
    if (t) return t;
    const firstLine = String(note.text || "").split(/\r?\n/).map((s) => s.trim()).find(Boolean);
    return firstLine ? firstLine.slice(0, 60) : "Ghi chú không tiêu đề";
  }

  function filtered() {
    const term = search.trim();
    if (!term) return notes;
    return notes.filter((n) => U.matchText((n.title || "") + " " + (n.text || ""), term));
  }

  function activeNote() {
    return notes.find((n) => n.key === activeKey) || null;
  }

  function render() {
    if (!mounted || !host) return;
    const list = filtered();
    const active = activeNote();

    host.innerHTML =
      '<div class="note-app">' +
        '<aside class="note-side">' +
          '<div class="note-side__head">' +
            '<label class="note-search">' + icon("search") +
              '<input id="noteSearch" type="search" placeholder="Tìm ghi chú…" spellcheck="false" value="' + esc(search) + '" />' +
            "</label>" +
            '<button type="button" class="btn btn--primary btn--sm" id="noteNew">' + icon("plus") + "Mới</button>" +
          "</div>" +
          '<div class="note-list" id="noteList">' +
            (list.length
              ? list.map((n) =>
                  '<button type="button" class="note-item' + (n.key === activeKey ? " is-active" : "") + '" data-note-key="' + esc(n.key) + '">' +
                    '<b class="note-item__title">' + esc(displayTitle(n)) + "</b>" +
                    '<span class="note-item__snip">' + esc(snippet(n)) + "</span>" +
                    '<span class="note-item__date">' + esc(U.formatDate(n.updatedAt)) + "</span>" +
                  "</button>"
                ).join("")
              : '<div class="note-empty">' + (notes.length ? "Không tìm thấy ghi chú nào." : "Chưa có ghi chú. Nhấn “Mới” để bắt đầu.") + "</div>") +
          "</div>" +
        "</aside>" +
        '<section class="note-main" id="noteMain">' +
          (active
            ? '<div class="note-editor">' +
                '<input class="note-editor__title" id="noteTitle" maxlength="200" placeholder="Tiêu đề ghi chú…" value="' + esc(active.title || "") + '" />' +
                '<textarea class="note-editor__text" id="noteText" placeholder="Viết gì đó…" spellcheck="false">' + esc(active.text || "") + "</textarea>" +
                '<div class="note-editor__foot">' +
                  '<span class="note-editor__meta" id="noteMeta"></span>' +
                  '<span class="spacer"></span>' +
                  '<button type="button" class="btn btn--danger btn--sm" id="noteDelete">' + icon("trash") + "Xoá ghi chú</button>" +
                "</div>" +
              "</div>"
            : '<div class="note-blank">' +
                '<div class="note-blank__art">' + icon("note") + "</div>" +
                "<h3>Chọn hoặc tạo một ghi chú</h3>" +
                "<p>Ghi chú được lưu cùng kho dữ liệu với archive — xuất hiện trong bản sao lưu.</p>" +
                '<button type="button" class="btn btn--primary" id="noteNewBlank">' + icon("plus") + "Ghi chú mới</button>" +
              "</div>") +
        "</section>" +
      "</div>";

    wire();
    updateMeta();
  }

  function updateMeta() {
    const meta = host.querySelector("#noteMeta");
    const active = activeNote();
    if (!meta || !active) return;
    meta.textContent = saving
      ? "Đang lưu…"
      : "Đã lưu · " + U.formatDate(active.updatedAt) + " " + new Date(active.updatedAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  }

  function wire() {
    const searchInput = host.querySelector("#noteSearch");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        search = searchInput.value;
        const pos = searchInput.selectionStart;
        render();
        const again = host.querySelector("#noteSearch");
        if (again) { again.focus(); again.setSelectionRange(pos, pos); }
      });
    }
    const newBtn = host.querySelector("#noteNew") || host.querySelector("#noteNewBlank");
    if (newBtn) newBtn.addEventListener("click", createNote);

    const list = host.querySelector("#noteList");
    if (list) {
      list.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-note-key]");
        if (!btn) return;
        flush();
        activeKey = btn.dataset.noteKey;
        render();
      });
    }

    if (activeNote()) {
      const titleInput = host.querySelector("#noteTitle");
      const textInput = host.querySelector("#noteText");
      [titleInput, textInput].forEach((input) => {
        if (!input) return;
        input.addEventListener("input", () => {
          const active = activeNote();
          if (!active) return;
          active.title = titleInput.value;
          active.text = textInput.value;
          scheduleSave();
        });
      });
      const del = host.querySelector("#noteDelete");
      if (del) del.addEventListener("click", deleteActive);
    }
  }

  function scheduleSave() {
    saving = true;
    updateMeta();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 450);
  }

  async function flush() {
    clearTimeout(saveTimer);
    const active = activeNote();
    if (!active) { saving = false; return; }
    try {
      active.updatedAt = new Date().toISOString();
      await A.db.putNote(active);
    } catch (err) {
      A.ui.toast(err.message || "Không lưu được ghi chú.", "bad");
    } finally {
      saving = false;
    }
    if (!mounted) return;
    // Update the list row without nuking the textarea focus.
    const list = host.querySelector("#noteList");
    const item = list && list.querySelector('[data-note-key="' + active.key + '"]');
    if (item) {
      item.querySelector(".note-item__title").textContent = displayTitle(active);
      item.querySelector(".note-item__snip").textContent = snippet(active);
      item.querySelector(".note-item__date").textContent = U.formatDate(active.updatedAt);
    }
    updateMeta();
  }

  async function createNote() {
    await flush();
    try {
      const note = await A.db.putNote({ title: "", text: "" });
      notes.unshift(note);
      activeKey = note.key;
      search = "";
      render();
      const titleInput = host.querySelector("#noteTitle");
      if (titleInput) titleInput.focus();
    } catch (err) {
      A.ui.toast(err.message || "Không tạo được ghi chú.", "bad");
    }
  }

  async function deleteActive() {
    const active = activeNote();
    if (!active) return;
    const ok = await A.ui.confirm({
      title: "Xoá ghi chú?",
      messageHtml: 'Ghi chú <span class="confirm__name">' + esc(displayTitle(active)) + "</span> sẽ bị xoá khỏi kho dữ liệu trên máy này.",
      confirmLabel: "Xoá ghi chú",
      danger: true,
    });
    if (!ok) return;
    clearTimeout(saveTimer);
    try {
      await A.db.deleteNote(active.key);
      const index = notes.findIndex((n) => n.key === active.key);
      notes.splice(index, 1);
      const next = filtered()[Math.min(index, Math.max(0, filtered().length - 1))] || notes[0] || null;
      activeKey = next ? next.key : null;
      A.ui.toast("Đã xoá ghi chú.", "good");
      render();
    } catch (err) {
      A.ui.toast(err.message || "Không xoá được ghi chú.", "bad");
    }
  }

  async function reload(keepKey) {
    await flush();
    notes = await A.db.allNotes();
    if (keepKey && notes.some((n) => n.key === activeKey)) { /* keep */ }
    else if (!notes.some((n) => n.key === activeKey)) {
      activeKey = notes.length ? notes[0].key : null;
    }
    render();
  }

  function toolsHtml() {
    return '<button class="tb-btn tb-btn--accent" id="noteToolNew" title="Ghi chú mới" aria-label="Ghi chú mới">' +
      icon("plus") + "<span>Ghi chú mới</span></button>";
  }

  function wireTools(tools) {
    const btn = tools.querySelector("#noteToolNew");
    if (btn) btn.addEventListener("click", createNote);
  }

  function mount(hostEl) {
    host = hostEl;
    mounted = true;
    reload(false).catch((err) => {
      host.innerHTML = '<div class="note-blank"><h3>Không đọc được kho ghi chú</h3><p>' + esc(err.message || "") + "</p></div>";
    });
  }

  function unmount() {
    mounted = false;
    flush().catch(() => {});
  }

  A.noteApp = { mount, unmount, toolsHtml, wireTools, reload: () => reload(true) };
})(window.Archive = window.Archive || {});
