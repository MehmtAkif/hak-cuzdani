// Uygunluk motoru: saf fonksiyonlar, DOM'a ve depolamaya dokunmaz (birim testleri bunu çalıştırır).

import { PARAMETRELER_2026, esikler } from "./parametreler.js";
import { PROGRAMLAR } from "./programlar.js";
import { BELGE_TURLERI, belgeDurumu, kullanilabilir } from "./belgeler.js";

export const SONUC = Object.freeze({
  UYGUN: "uygun", // tüm şartlar sağlanıyor, karar kurala bağlı
  OLASI: "olasi", // şartlar sağlanıyor ama son karar kurumun takdirinde
  EKSIK_BILGI: "eksikBilgi", // en az bir şart değerlendirilemedi
  DEGIL: "degil", // en az bir şart sağlanmıyor
});

const SIRA = { uygun: 0, olasi: 1, eksikBilgi: 2, degil: 3 };

/** Hane gelirini hesaplar. Bir üyenin geliri boşsa hesap "bilinmiyor" sayılır. */
export function haneHesabi(hane) {
  const uyeSayisi = hane.uyeler.length;
  const gelirBilinmiyor =
    uyeSayisi === 0 || hane.uyeler.some((u) => u.aylikGelir === "" || u.aylikGelir == null || Number.isNaN(Number(u.aylikGelir)));
  const toplamGelir = gelirBilinmiyor ? null : hane.uyeler.reduce((t, u) => t + Number(u.aylikGelir), 0);
  return {
    uyeSayisi,
    toplamGelir,
    kisiBasiGelir: gelirBilinmiyor ? null : Math.round((toplamGelir / uyeSayisi) * 100) / 100,
    gelirBilinmiyor,
  };
}

/** Koşul sonuçlarından tek bir program sonucu çıkarır. */
export function sonucuBirlestir(kosulSonuclari, takdirVar) {
  if (kosulSonuclari.some((k) => k.durum === false)) return SONUC.DEGIL;
  if (kosulSonuclari.some((k) => k.durum === null)) return SONUC.EKSIK_BILGI;
  if (takdirVar || kosulSonuclari.some((k) => !k.kesin)) return SONUC.OLASI;
  return SONUC.UYGUN;
}

/** Programın istediği belgeleri cüzdanla karşılaştırır. */
export function belgeKontrolu(program, aday, cuzdan, bugun) {
  const tamam = [];
  const eksik = [];
  const eski = [];
  for (const istek of program.belgeler) {
    const sahip = istek.kimin === "hane" ? null : aday?.id ?? null;
    const adaylar = cuzdan.filter(
      (b) => b.tur === istek.tur && (istek.kimin === "hane" ? true : b.kisiId === sahip),
    );
    const kullanilir = adaylar.find((b) => kullanilabilir(b, bugun));
    const kayit = { tur: istek.tur, ad: BELGE_TURLERI[istek.tur].ad, kimin: istek.kimin };
    if (kullanilir) tamam.push({ ...kayit, belgeId: kullanilir.id, ...belgeDurumu(kullanilir, bugun) });
    else if (adaylar.length) eski.push({ ...kayit, belgeId: adaylar[0].id, ...belgeDurumu(adaylar[0], bugun) });
    else eksik.push(kayit);
  }
  return { tamam, eksik, eski };
}

/**
 * Haneyi bütün programlara karşı değerlendirir.
 * @param {object} hane  { il, ilce, uyeler: [...] }
 * @param {object[]} cuzdan  belgeler: { id, tur, kisiId|null, belgeTarihi, bitisTarihi? }
 * @returns {object[]} her (program, aday) çifti için bir sonuç; en umutlu olan önce
 */
export function degerlendir(hane, cuzdan = [], { bugun = new Date(), p = PARAMETRELER_2026, programlar = PROGRAMLAR } = {}) {
  const e = esikler(p);
  const hesap = haneHesabi(hane);
  const basvuran = hane.uyeler.find((u) => u.yakinlik === "kendisi") ?? hane.uyeler[0] ?? null;
  const sonuclar = [];

  for (const program of programlar) {
    const adaylar = program.kapsam === "kisi" ? program.adaylar(hane) : [basvuran].filter(Boolean);
    for (const aday of adaylar) {
      const ctx = { hane, aday, hesap, p, e };
      const kosulSonuclari = program.kosullar.map((k) => ({
        aciklama: k.aciklama,
        kesin: k.kesin,
        durum: k.kontrol(ctx),
        detay: k.detay ? k.detay(ctx) : null,
      }));
      const sonuc = sonucuBirlestir(kosulSonuclari, Boolean(program.takdir));
      sonuclar.push({
        anahtar: `${program.id}:${program.kapsam === "kisi" ? aday.id : "hane"}`,
        program,
        aday: program.kapsam === "kisi" ? aday : null,
        sonuc,
        kosullar: kosulSonuclari,
        tutar: program.tutar(ctx),
        belgeler: belgeKontrolu(program, aday, cuzdan, bugun),
      });
    }
  }
  return sonuclar.sort((a, b) => SIRA[a.sonuc] - SIRA[b.sonuc]);
}

/** Özet sayılar: ana ekrandaki "3 hak bulundu" kartı için. */
export function ozet(sonuclar) {
  const say = (s) => sonuclar.filter((x) => x.sonuc === s).length;
  return {
    uygun: say(SONUC.UYGUN),
    olasi: say(SONUC.OLASI),
    eksikBilgi: say(SONUC.EKSIK_BILGI),
    degil: say(SONUC.DEGIL),
    eksikBelge: new Set(
      sonuclar
        .filter((x) => x.sonuc !== SONUC.DEGIL)
        .flatMap((x) => [...x.belgeler.eksik, ...x.belgeler.eski].map((b) => `${b.tur}:${b.kimin === "hane" ? "hane" : x.aday?.id}`)),
    ).size,
  };
}
