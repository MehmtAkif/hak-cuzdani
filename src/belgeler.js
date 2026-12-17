// Belge türleri. "tazelikGun": kurumların genelde kabul ettiği en eski belge yaşı (gün).
// Bu bir hatırlatma eşiğidir, mevzuat değil: kurum farklı isterse belge kartından değiştirilebilir.
// "sureli": belgenin kendi üstünde bir bitiş tarihi olabilir (ör. süreli sağlık kurulu raporu).

export const BELGE_TURLERI = Object.freeze({
  kimlik: {
    ad: "T.C. kimlik kartı",
    nereden: "Nüfus Müdürlüğü",
    tazelikGun: null,
    sureli: true,
  },
  nufusKayit: {
    ad: "Vukuatlı nüfus kayıt örneği",
    nereden: "e-Devlet › Nüfus Kayıt Örneği Belgesi Sorgulama",
    edevlet: true,
    tazelikGun: 30,
  },
  yerlesimYeri: {
    ad: "Yerleşim yeri (ikametgâh) belgesi",
    nereden: "e-Devlet › Yerleşim Yeri (İkametgâh) ve Diğer Adres Belgesi",
    edevlet: true,
    tazelikGun: 30,
  },
  ogrenciBelgesi: {
    ad: "Öğrenci belgesi",
    nereden: "e-Devlet › YÖK veya MEB Öğrenci Belgesi Sorgulama",
    edevlet: true,
    tazelikGun: 30,
  },
  sgkTescil: {
    ad: "SGK tescil ve hizmet dökümü",
    nereden: "e-Devlet › SGK Tescil ve Hizmet Dökümü",
    edevlet: true,
    tazelikGun: 30,
  },
  gelirBelgesi: {
    ad: "Gelir belgesi (bordro / emekli aylık belgesi)",
    nereden: "İşveren veya e-Devlet › SGK Emekli Aylık Bilgisi",
    tazelikGun: 45,
  },
  malVarligi: {
    ad: "Tapu ve araç kaydı dökümü",
    nereden: "e-Devlet › Tapu Bilgileri Sorgulama / Araç Sorgulama",
    edevlet: true,
    tazelikGun: 30,
  },
  saglikRaporu: {
    ad: "Engelli sağlık kurulu raporu",
    nereden: "Yetkili hastane sağlık kurulu / e-Devlet › Engelli Sağlık Kurulu Raporu",
    tazelikGun: null,
    sureli: true,
  },
  devamDurumu: {
    ad: "Okul devam durumu belgesi",
    nereden: "Okul müdürlüğü / e-Okul",
    tazelikGun: 60,
  },
  ikamet: {
    ad: "Kira sözleşmesi veya tapu",
    nereden: "Ev sahibi / Tapu Müdürlüğü",
    tazelikGun: null,
  },
});

const GUN_MS = 24 * 60 * 60 * 1000;

/**
 * Cüzdandaki bir belgenin bugünkü durumu.
 * Saatler yok sayılır: yalnızca takvim günü karşılaştırılır.
 * @returns {{durum: "gecerli"|"eskimis"|"suresiDolmus"|"yakindaDolacak", kalanGun: number|null, sonTarih: string|null}}
 *   sonTarih: belgenin kullanılabileceği son gün (YYYY-MM-DD); kalanGun: bugünden o güne kalan gün.
 */
export function belgeDurumu(belge, bugun = new Date()) {
  const tur = BELGE_TURLERI[belge.tur];
  if (!tur) throw new Error(`Bilinmeyen belge türü: ${belge.tur}`);
  const bugunNo = gunNo(bugun);

  const bitisNo = belge.bitisTarihi ? gunNo(belge.bitisTarihi) : null;
  const tazelik = belge.tazelikGun ?? tur.tazelikGun;
  const tazelikNo = tazelik != null && belge.belgeTarihi ? gunNo(belge.belgeTarihi) + tazelik : null;

  const adaylar = [
    bitisNo != null && { no: bitisNo, gecti: "suresiDolmus", esik: 30 },
    tazelikNo != null && { no: tazelikNo, gecti: "eskimis", esik: 7 },
  ].filter(Boolean);
  if (!adaylar.length) return { durum: "gecerli", kalanGun: null, sonTarih: null };

  const enYakin = adaylar.reduce((a, b) => (b.no < a.no ? b : a));
  const kalanGun = enYakin.no - bugunNo;
  const sonTarih = new Date(enYakin.no * GUN_MS).toISOString().slice(0, 10);
  const durum = kalanGun < 0 ? enYakin.gecti : kalanGun <= enYakin.esik ? "yakindaDolacak" : "gecerli";
  return { durum, kalanGun, sonTarih };
}

/** Tarihi (Date ya da "YYYY-MM-DD") 1970'ten bu yana gün sayısına çevirir; saat dilimi kaymasını önler. */
export function gunNo(t) {
  if (typeof t === "string") {
    const [y, a, g] = t.slice(0, 10).split("-").map(Number);
    return Date.UTC(y, a - 1, g) / GUN_MS;
  }
  return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / GUN_MS;
}

/** Bir belge "kullanılabilir" mi: geçerli ya da yakında dolacak (ama henüz dolmamış). */
export function kullanilabilir(belge, bugun) {
  const { durum } = belgeDurumu(belge, bugun);
  return durum === "gecerli" || durum === "yakindaDolacak";
}
