// iShot Offline IndexedDB History Storage (100% Private)
// Author: imonz | https://imonz.ir

const ISHOT_DB_NAME = "iShotHistoryDB";
const ISHOT_DB_VERSION = 1;
const ISHOT_STORE = "captures";

function openIShotDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(ISHOT_DB_NAME, ISHOT_DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(ISHOT_STORE)) {
        const store = db.createObjectStore(ISHOT_STORE, { keyPath: "id" });
        store.createIndex("timestamp", "timestamp", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveCaptureToHistory(item) {
  const db = await openIShotDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ISHOT_STORE, "readwrite");
    const store = tx.objectStore(ISHOT_STORE);
    const record = {
      id: item.id || `ishot_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      dataUrl: item.dataUrl,
      title: item.title || "Untitled Capture",
      url: item.url || "",
      width: item.width || 0,
      height: item.height || 0,
      timestamp: item.timestamp || Date.now()
    };
    store.put(record);
    tx.oncomplete = () => resolve(record);
    tx.onerror = () => reject(tx.error);
  });
}

async function getAllHistoryCaptures() {
  const db = await openIShotDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ISHOT_STORE, "readonly");
    const store = tx.objectStore(ISHOT_STORE);
    const req = store.getAll();
    req.onsuccess = () => {
      const list = req.result || [];
      list.sort((a, b) => b.timestamp - a.timestamp);
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

async function deleteHistoryCapture(id) {
  const db = await openIShotDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ISHOT_STORE, "readwrite");
    tx.objectStore(ISHOT_STORE).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

async function clearAllHistoryCaptures() {
  const db = await openIShotDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ISHOT_STORE, "readwrite");
    tx.objectStore(ISHOT_STORE).clear();
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}
