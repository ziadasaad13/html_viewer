/* ==========================================================================
   ViewHTML — IndexedDB Persistent Library (with localStorage fallback)
   Stores large HTML files & bundled ZIP apps permanently on the device
   ========================================================================== */

(function (global) {
  'use strict';

  const DB_NAME = 'viewhtml_library_db';
  const DB_VERSION = 1;
  const STORE = 'files';
  const FALLBACK_KEY = 'viewhtml_recent_v1';
  const MAX_ITEMS = 24;

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  function readFallback() {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function writeFallback(list) {
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(list.slice(0, 8)));
    } catch {}
  }

  async function list() {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).getAll();
        req.onsuccess = () => {
          const items = req.result || [];
          items.sort((a, b) => {
            if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
            return (b.updatedAt || 0) - (a.updatedAt || 0);
          });
          resolve(items);
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      return readFallback().sort((a, b) => {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });
    }
  }

  async function save(name, html, meta) {
    const size = new TextEncoder().encode(html).length;
    const bundledCount = (meta && meta.bundledCount) || 0;
    const iosScore = (meta && typeof meta.iosScore === 'number') ? meta.iosScore : null;
    const now = Date.now();

    try {
      const items = await list();
      const existing = items.find((i) => i.name === name);
      const record = {
        id: existing ? existing.id : `f_${now}_${Math.random().toString(36).slice(2, 7)}`,
        name,
        html,
        size,
        bundledCount,
        iosScore,
        pinned: existing ? Boolean(existing.pinned) : false,
        updatedAt: now
      };

      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });

      // Prune oldest unpinned beyond MAX_ITEMS
      const after = await list();
      const unpinned = after.filter((i) => !i.pinned);
      if (after.length > MAX_ITEMS && unpinned.length > 0) {
        const toDelete = unpinned.slice(unpinned.length - (after.length - MAX_ITEMS));
        const tx2 = db.transaction(STORE, 'readwrite');
        const st = tx2.objectStore(STORE);
        toDelete.forEach((d) => st.delete(d.id));
      }
      return record;
    } catch {
      if (size > 200 * 1024) return null;
      const items = readFallback().filter((i) => i.name !== name);
      const record = { id: `f_${now}`, name, html, size, bundledCount, iosScore, pinned: false, updatedAt: now };
      items.unshift(record);
      writeFallback(items);
      return record;
    }
  }

  async function togglePin(id) {
    try {
      const db = await openDB();
      const items = await list();
      const target = items.find((i) => i.id === id);
      if (!target) return;
      target.pinned = !target.pinned;
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(target);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      const items = readFallback();
      const t = items.find((i) => i.id === id);
      if (t) {
        t.pinned = !t.pinned;
        writeFallback(items);
      }
    }
  }

  async function remove(id) {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      writeFallback(readFallback().filter((i) => i.id !== id));
    }
  }

  async function clearAll() {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      localStorage.removeItem(FALLBACK_KEY);
    }
  }

  global.ViewHTMLLibrary = { list, save, togglePin, remove, clearAll };
})(window);
