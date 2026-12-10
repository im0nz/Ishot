// iShot Offline IndexedDB Storage (Lossless PNG) — by iMonZ
const ISHOT_DB_NAME = "iShotOfflineDB";
const ISHOT_DB_VERSION = 1;
const ISHOT_STORE = "captures";
const ISHOT_MAX_RECORDS = 40;

function openIShotDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(ISHOT_DB_NAME, ISHOT_DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(ISHOT_STORE)) {
        const store = db.createObjectStore(ISHOT_STORE, { keyPath: "id", autoIncrement: true });
        store.createIndex("createdAt", "createdAt", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveCaptureRecord(record) {
  const db = await openIShotDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ISHOT_STORE, "readwrite");
    const store = tx.objectStore(ISHOT_STORE);
    const req = store.add({
      dataUrl: record.dataUrl,
      title: record.title || "Screenshot",
      url: record.url || "",
      mode: record.mode || "capture",
      width: record.width || 0,
      height: record.height || 0,
      createdAt: Date.now()
    });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).then(async (id) => {
    await pruneOldCaptures(ISHOT_MAX_RECORDS).catch(() => {});
    return id;
  });
}

async function pruneOldCaptures(keep) {
  const db = await openIShotDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ISHOT_STORE, "readwrite");
    const store = tx.objectStore(ISHOT_STORE);
    const req = store.getAllKeys();
    req.onsuccess = () => {
      const keys = (req.result || []).sort((a, b) => a - b);
      const extra = keys.length - keep;
      for (let i = 0; i < extra; i++) store.delete(keys[i]);
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getAllCaptures(limit = ISHOT_MAX_RECORDS) {
  const db = await openIShotDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ISHOT_STORE, "readonly");
    const store = tx.objectStore(ISHOT_STORE);
    const req = store.getAll();
    req.onsuccess = () => {
      const items = (req.result || []).sort((a, b) => b.createdAt - a.createdAt);
      resolve(items.slice(0, limit));
    };
    req.onerror = () => reject(req.error);
  });
}

async function deleteCaptureById(id) {
  const db = await openIShotDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ISHOT_STORE, "readwrite");
    const store = tx.objectStore(ISHOT_STORE);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function clearAllCaptures() {
  const db = await openIShotDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ISHOT_STORE, "readwrite");
    const store = tx.objectStore(ISHOT_STORE);
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
