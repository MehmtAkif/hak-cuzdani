// Tüm veri cihazda kalır (KVKK): profil + belge bilgileri localStorage'da,
// belge dosyalarının kendisi IndexedDB'de. Sunucuya hiçbir şey gönderilmez.

const ANAHTAR = "hak-cuzdani:v1";
const DB_ADI = "hak-cuzdani-dosyalar";

export function bosDurum() {
  return { hane: { il: "", ilce: "", uyeler: [] }, cuzdan: [] };
}

export function yukle() {
  try {
    const ham = localStorage.getItem(ANAHTAR);
    if (!ham) return bosDurum();
    return dogrula(JSON.parse(ham));
  } catch {
    return bosDurum();
  }
}

export function kaydet(durum) {
  localStorage.setItem(ANAHTAR, JSON.stringify(durum));
}

/** İçe aktarılan / okunan JSON'u beklenen şekle zorlar; bozuk dosya uygulamayı kırmasın. */
export function dogrula(veri) {
  if (!veri || typeof veri !== "object") throw new Error("Geçersiz dosya");
  const hane = veri.hane ?? {};
  if (!Array.isArray(hane.uyeler)) throw new Error("Dosyada hane üyeleri yok");
  return {
    hane: { il: String(hane.il ?? ""), ilce: String(hane.ilce ?? ""), uyeler: hane.uyeler.map((u) => ({ ...u, id: String(u.id) })) },
    cuzdan: Array.isArray(veri.cuzdan) ? veri.cuzdan.map((b) => ({ ...b, id: String(b.id) })) : [],
  };
}

export function yeniKimlik() {
  const r = crypto.getRandomValues(new Uint32Array(2));
  return `${Date.now().toString(36)}${r[0].toString(36)}${r[1].toString(36)}`.slice(0, 16);
}

// ---- IndexedDB: belge dosyaları ----
function db() {
  return new Promise((coz, red) => {
    const istek = indexedDB.open(DB_ADI, 1);
    istek.onupgradeneeded = () => istek.result.createObjectStore("dosyalar");
    istek.onsuccess = () => coz(istek.result);
    istek.onerror = () => red(istek.error);
  });
}

async function islem(mod, fn) {
  const d = await db();
  return new Promise((coz, red) => {
    const tx = d.transaction("dosyalar", mod);
    const sonuc = fn(tx.objectStore("dosyalar"));
    tx.oncomplete = () => coz(sonuc?.result);
    tx.onerror = () => red(tx.error);
  });
}

export const dosyaKaydet = (id, blob) => islem("readwrite", (s) => s.put(blob, id));
export const dosyaGetir = (id) => islem("readonly", (s) => s.get(id));
export const dosyaSil = (id) => islem("readwrite", (s) => s.delete(id));
export const dosyalariTemizle = () => islem("readwrite", (s) => s.clear());
