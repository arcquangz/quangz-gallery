/* Archive OS — IndexedDB persistence + image pipeline
   Ported from archive-web/assets/js/db.js. Same DB, same stores, same version.
   Notes live in the assets store with kind:"note" (no blob) so the old app
   still opens the database at version 1 without a VersionError. */
(function (A) {
  "use strict";

  const DB_NAME = "archive_of_nguoi_tinh_mua_ha";
  const DB_VERSION = 1;
  const STORE_ANIME = "anime";
  const STORE_ASSETS = "assets";
  const NOTE_KIND = "note";

  const MAX_UPLOAD_BYTES = 24 * 1024 * 1024;
  const ACCEPTED = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

  let opening = null;

  function open() {
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("Trình duyệt này không hỗ trợ IndexedDB."));
        return;
      }
      let req;
      try {
        req = indexedDB.open(DB_NAME, DB_VERSION);
      } catch (err) {
        reject(new Error("Không mở được cơ sở dữ liệu cục bộ: " + err.message));
        return;
      }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_ANIME)) {
          const store = db.createObjectStore(STORE_ANIME, { keyPath: "id", autoIncrement: true });
          store.createIndex("status", "status", { unique: false });
          store.createIndex("updatedAt", "updatedAt", { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_ASSETS)) {
          db.createObjectStore(STORE_ASSETS, { keyPath: "key" });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          opening = null;
        };
        resolve(db);
      };
      req.onerror = () => reject(new Error("Không mở được cơ sở dữ liệu cục bộ: " + (req.error && req.error.message)));
      req.onblocked = () => reject(new Error("Cơ sở dữ liệu đang bị một tab khác khoá. Hãy đóng các tab cũ rồi thử lại."));
    });
    return opening;
  }

  function wrap(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function withTx(storeName, mode, fn) {
    return open().then((db) => new Promise((resolve, reject) => {
      let tx;
      let settled = false;
      let result;
      const fail = (err) => {
        if (settled) return;
        settled = true;
        reject(err || new Error("Giao dịch cơ sở dữ liệu thất bại."));
      };
      try {
        tx = db.transaction(storeName, mode);
      } catch (err) {
        fail(err);
        return;
      }
      tx.oncomplete = () => {
        if (settled) return;
        settled = true;
        resolve(result);
      };
      tx.onerror = () => fail(tx.error);
      tx.onabort = () => fail(tx.error);
      Promise.resolve()
        .then(() => fn(tx.objectStore(storeName), tx))
        .then((value) => { result = value; })
        .catch((err) => {
          try { tx.abort(); } catch (_) { /* transaction already settled */ }
          fail(err);
        });
    }));
  }

  /* ---------------- anime records ---------------- */

  function allAnime() {
    return withTx(STORE_ANIME, "readonly", (store) => wrap(store.getAll()).then((rows) => rows || []));
  }

  function putAnime(record) {
    return withTx(STORE_ANIME, "readwrite", (store) =>
      wrap(store.put(record)).then((key) => {
        const next = Object.assign({}, record);
        if (next.id == null) next.id = key;
        return next;
      })
    );
  }

  function deleteAnime(id) {
    return withTx(STORE_ANIME, "readwrite", (store) => wrap(store.delete(id)));
  }

  function clearAnime() {
    return withTx(STORE_ANIME, "readwrite", (store) => wrap(store.clear()));
  }

  function replaceAllAnime(rows) {
    return withTx(STORE_ANIME, "readwrite", async (store) => {
      await wrap(store.clear());
      for (let i = 0; i < rows.length; i += 1) {
        await wrap(store.put(rows[i]));
      }
    });
  }

  /* ---------------- assets (images + notes) ---------------- */

  function allAssets() {
    return withTx(STORE_ASSETS, "readonly", (store) => wrap(store.getAll()).then((rows) => rows || []));
  }

  function getAsset(key) {
    return withTx(STORE_ASSETS, "readonly", (store) => wrap(store.get(key)));
  }

  function putAsset(record) {
    return withTx(STORE_ASSETS, "readwrite", (store) => wrap(store.put(record)).then(() => record));
  }

  function deleteAsset(key) {
    return withTx(STORE_ASSETS, "readwrite", (store) => wrap(store.delete(key)));
  }

  function clearAssets() {
    return withTx(STORE_ASSETS, "readwrite", (store) => wrap(store.clear()));
  }

  /* ---------------- notes (same store, kind:"note") ---------------- */

  async function allNotes() {
    const rows = await allAssets();
    return rows
      .filter((r) => r && r.kind === NOTE_KIND && typeof r.text === "string")
      .sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
  }

  async function putNote(note) {
    const now = new Date().toISOString();
    const record = {
      key: (note && note.key) || A.util.uid("note"),
      kind: NOTE_KIND,
      title: String((note && note.title) || "").slice(0, 200),
      text: String((note && note.text) || "").slice(0, 50000),
      createdAt: (note && note.createdAt) || now,
      updatedAt: (note && note.updatedAt) || now,
    };
    await putAsset(record);
    return record;
  }

  function deleteNote(key) {
    return deleteAsset(key);
  }

  /* ---------------- image decoding + encoding ---------------- */

  async function decode(file) {
    if (typeof createImageBitmap === "function") {
      try {
        return await createImageBitmap(file);
      } catch (_) { /* fall through to <img> decoding */ }
    }
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Không đọc được ảnh này.")); };
      img.src = url;
    });
  }

  function resize(source, maxWidth, quality) {
    const sw = source.width || source.naturalWidth;
    const sh = source.height || source.naturalHeight;
    if (!sw || !sh) return Promise.reject(new Error("Ảnh không hợp lệ."));
    const scale = Math.min(1, maxWidth / sw);
    const width = Math.max(1, Math.round(sw * scale));
    const height = Math.max(1, Math.round(sh * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return Promise.reject(new Error("Không khởi tạo được canvas xử lý ảnh."));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, width, height);

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) { reject(new Error("Không mã hoá được ảnh.")); return; }
        resolve({ blob, width, height });
      }, "image/webp", quality);
    });
  }

  /**
   * Validate, resize and persist an uploaded image.
   * Returns the asset keys the record should point at.
   */
  async function importImage(file, kind) {
    if (!file) throw new Error("Chưa chọn ảnh.");
    const type = String(file.type || "").toLowerCase();
    const namedImage = A.util.isImageName(file.name);
    if (ACCEPTED.indexOf(type) === -1 && !namedImage) {
      throw new Error("Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP.");
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error("Ảnh quá lớn (tối đa 24 MB).");
    }

    const bitmap = await decode(file);
    const now = new Date().toISOString();
    const key = A.util.uid(kind);
    const isBanner = kind === "banner";
    const isSquare = kind === "avatar" || kind === "icon";
    const isWallpaper = kind === "wallpaper";
    const maxWidth = isWallpaper ? 2560 : isBanner ? 1920 : isSquare ? 512 : 1000;
    const quality = isBanner || isWallpaper ? 0.85 : 0.88;

    try {
      const full = await resize(bitmap, maxWidth, quality);
      await putAsset({
        key,
        kind,
        blob: full.blob,
        mime: "image/webp",
        width: full.width,
        height: full.height,
        size: full.blob.size,
        createdAt: now,
      });
      A.media.register(key, full.blob);

      let thumbKey = null;
      if (!isBanner && !isSquare && !isWallpaper) {
        const thumb = await resize(bitmap, 460, 0.8);
        thumbKey = key + "_thumb";
        await putAsset({
          key: thumbKey,
          kind: "posterThumb",
          blob: thumb.blob,
          mime: "image/webp",
          width: thumb.width,
          height: thumb.height,
          size: thumb.blob.size,
          createdAt: now,
        });
        A.media.register(thumbKey, thumb.blob);
      }

      return { key, thumbKey, width: full.width, height: full.height, size: full.blob.size };
    } finally {
      if (typeof bitmap.close === "function") bitmap.close();
    }
  }

  /* ---------------- export / import ---------------- */

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error || new Error("Không đọc được dữ liệu ảnh."));
      reader.readAsDataURL(blob);
    });
  }

  function dataUrlToBlob(dataUrl) {
    const comma = String(dataUrl).indexOf(",");
    if (comma === -1) throw new Error("Dữ liệu ảnh trong bản sao lưu không hợp lệ.");
    const header = dataUrl.slice(0, comma);
    const body = dataUrl.slice(comma + 1);
    const mimeMatch = /data:([^;]+)/.exec(header);
    const mime = mimeMatch ? mimeMatch[1] : "image/webp";
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  async function exportPayload(animeRows) {
    const assets = await allAssets();
    const packed = [];
    const notes = [];
    for (let i = 0; i < assets.length; i += 1) {
      const rec = assets[i];
      if (!rec) continue;
      if (rec.kind === NOTE_KIND) {
        notes.push({
          title: rec.title || "",
          text: rec.text || "",
          createdAt: rec.createdAt || "",
          updatedAt: rec.updatedAt || rec.createdAt || "",
        });
        continue;
      }
      if (!rec.blob) continue;
      packed.push({
        key: rec.key,
        kind: rec.kind,
        mime: rec.mime,
        width: rec.width,
        height: rec.height,
        createdAt: rec.createdAt,
        data: await blobToDataUrl(rec.blob),
      });
    }
    return {
      app: "QuangZ Gallery",
      format: "archive-backup",
      version: 2,
      exportedAt: new Date().toISOString(),
      settings: A.settings ? A.settings.exportable() : null,
      anime: animeRows,
      assets: packed,
      notes,
    };
  }

  async function importPayload(payload, mode) {
    if (!payload || payload.format !== "archive-backup" || !Array.isArray(payload.anime)) {
      throw new Error("Tệp này không phải bản sao lưu của Archive.");
    }

    const assets = Array.isArray(payload.assets) ? payload.assets : [];
    if (mode === "replace") {
      await clearAnime();
      await clearAssets();
      A.media.reset();
    }

    const existingKeys = new Set((await allAssets()).map((a) => a.key));
    const now = new Date().toISOString();
    for (let i = 0; i < assets.length; i += 1) {
      const a = assets[i];
      if (!a || !a.key || !a.data) continue;
      if (existingKeys.has(a.key)) continue;
      const blob = dataUrlToBlob(a.data);
      await putAsset({
        key: a.key,
        kind: a.kind || "poster",
        blob,
        mime: a.mime || blob.type,
        width: a.width || 0,
        height: a.height || 0,
        size: blob.size,
        createdAt: a.createdAt || now,
      });
      A.media.register(a.key, blob);
      existingKeys.add(a.key);
    }

    /* Notes ride along in the same backup. Merge mode gives them fresh keys
       plus fresh timestamps so real notes on this machine are never overwritten. */
    const incomingNotes = Array.isArray(payload.notes) ? payload.notes : [];
    let notesImported = 0;
    for (let i = 0; i < incomingNotes.length; i += 1) {
      const n = incomingNotes[i];
      if (!n || typeof n.text !== "string") continue;
      const record = {
        key: A.util.uid("note"),
        kind: NOTE_KIND,
        title: String(n.title || "").slice(0, 200),
        text: String(n.text || "").slice(0, 50000),
        createdAt: n.createdAt || now,
        updatedAt: n.updatedAt || n.createdAt || now,
      };
      await putAsset(record);
      notesImported += 1;
    }

    const rows = payload.anime;
    if (mode === "replace") {
      await replaceAllAnime(rows);
    } else {
      for (let i = 0; i < rows.length; i += 1) {
        const row = Object.assign({}, rows[i]);
        // Merge never overwrites: incoming rows always get a fresh identity.
        delete row.id;
        await putAnime(row);
      }
    }
    return { anime: rows.length, assets: assets.length, notes: notesImported };
  }

  async function estimate() {
    if (!navigator.storage || !navigator.storage.estimate) return null;
    try { return await navigator.storage.estimate(); } catch (_) { return null; }
  }

  A.db = {
    open,
    allAnime,
    putAnime,
    deleteAnime,
    clearAnime,
    replaceAllAnime,
    allAssets,
    getAsset,
    putAsset,
    deleteAsset,
    clearAssets,
    importImage,
    exportPayload,
    importPayload,
    estimate,
    allNotes,
    putNote,
    deleteNote,
  };

  /* ---------------- media URL cache ---------------- */

  const urls = new Map();

  A.media = {
    register(key, blob) {
      if (!key || !blob) return "";
      if (urls.has(key)) return urls.get(key);
      const url = URL.createObjectURL(blob);
      urls.set(key, url);
      return url;
    },
    url(key) { return key ? urls.get(key) || "" : ""; },
    thumb(key, thumbKey) { return urls.get(thumbKey) || urls.get(key) || ""; },
    forget(key) {
      if (!key) return;
      const url = urls.get(key);
      if (url) URL.revokeObjectURL(url);
      urls.delete(key);
    },
    reset() {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    },
    async preload() {
      const assets = await allAssets();
      assets.forEach((a) => {
        if (a && a.key && a.blob) {
          if (!urls.has(a.key)) urls.set(a.key, URL.createObjectURL(a.blob));
        }
      });
      return assets.length;
    },
  };
})(window.Archive = window.Archive || {});
