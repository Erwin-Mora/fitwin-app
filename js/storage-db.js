/* FITWIN v3.9.6 - js/storage-db.js (Capa 1: IndexedDB para fotos de progreso y audio propio del temporizador) */

// -------------------- Fotos de progreso y audio propio (IndexedDB v2) --------------------
export const PHOTOS_DB_NAME = 'fitwin_photos_db';
export const PHOTOS_STORE_NAME = 'progress_photos';
export const AUDIO_STORE_NAME = 'custom_audio';
export let photosDbPromise = null;

export function openPhotosDB() {
  if (photosDbPromise) return photosDbPromise;
  photosDbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = indexedDB.open(PHOTOS_DB_NAME, 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PHOTOS_STORE_NAME)) {
        db.createObjectStore(PHOTOS_STORE_NAME, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(AUDIO_STORE_NAME)) {
        db.createObjectStore(AUDIO_STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      photosDbPromise = null;
      reject(req.error || new Error('No se pudo abrir IndexedDB'));
    };
  });
  return photosDbPromise;
}

export async function saveProgressPhoto(photo) {
  const db = await openPhotosDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTOS_STORE_NAME, 'readwrite');
    tx.objectStore(PHOTOS_STORE_NAME).put(photo);
    tx.oncomplete = () => resolve(photo);
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllProgressPhotos() {
  const db = await openPhotosDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTOS_STORE_NAME, 'readonly');
    const req = tx.objectStore(PHOTOS_STORE_NAME).getAll();
    req.onsuccess = () => {
      const rows = Array.isArray(req.result) ? req.result : [];
      rows.sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
      resolve(rows);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteProgressPhoto(id) {
  const db = await openPhotosDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTOS_STORE_NAME, 'readwrite');
    tx.objectStore(PHOTOS_STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearProgressPhotos() {
  const db = await openPhotosDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTOS_STORE_NAME, 'readwrite');
    tx.objectStore(PHOTOS_STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// -------------------- Audio personalizado del temporizador (IndexedDB) --------------------
export async function saveCustomTimerAudio({ name, mimeType, dataUrl }) {
  const db = await openPhotosDB();
  const record = {
    id: 'timer_sound',
    name: String(name || 'Audio personalizado').slice(0, 80),
    mimeType: String(mimeType || 'audio/mpeg'),
    dataUrl: String(dataUrl || ''),
    updatedAt: Date.now()
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
    tx.objectStore(AUDIO_STORE_NAME).put(record);
    tx.oncomplete = () => resolve(record);
    tx.onerror = () => reject(tx.error);
  });
}

export async function getCustomTimerAudio() {
  const db = await openPhotosDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE_NAME, 'readonly');
    const req = tx.objectStore(AUDIO_STORE_NAME).get('timer_sound');
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteCustomTimerAudio() {
  const db = await openPhotosDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
    tx.objectStore(AUDIO_STORE_NAME).delete('timer_sound');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function compressProgressPhotoFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 900;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Imagen no válida'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.readAsDataURL(file);
  });
}

