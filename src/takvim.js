// "Yenilemede her şeyi baştan yap" sorununa karşı: belge bitişleri ve program yenilemeleri
// için takvim (.ics, RFC 5545) dosyası üretir. Telefon/Google/Outlook takvimine eklenebilir.

import { BELGE_TURLERI, belgeDurumu, gunNo } from "./belgeler.js";
import { SONUC } from "./motor.js";

const GUN_MS = 24 * 60 * 60 * 1000;

const icsTarih = (d) => d.toISOString().slice(0, 10).replaceAll("-", "");
const kacis = (s) => String(s).replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

/** Takvime girecek olayları hesaplar (ICS'ten bağımsız, test edilebilir). */
export function hatirlaticilar(sonuclar, cuzdan, bugun = new Date()) {
  const olaylar = [];

  for (const b of cuzdan) {
    const { durum, sonTarih } = belgeDurumu(b, bugun);
    if (sonTarih == null || durum === "suresiDolmus" || durum === "eskimis") continue;
    const gun = new Date(`${sonTarih}T00:00:00Z`);
    olaylar.push({
      uid: `belge-${b.id}`,
      tarih: gun,
      baslik: `Yenile: ${BELGE_TURLERI[b.tur].ad}`,
      aciklama: `${BELGE_TURLERI[b.tur].nereden} — başvurularda kullanmak için yenileyin.`,
    });
  }

  for (const s of sonuclar) {
    if (s.sonuc === SONUC.DEGIL || !s.program.yenilemeAy) continue;
    const gun = new Date(gunNo(bugun) * GUN_MS);
    gun.setUTCMonth(gun.getUTCMonth() + s.program.yenilemeAy);
    olaylar.push({
      uid: `program-${s.anahtar}`,
      tarih: gun,
      baslik: `Hak kontrolü: ${s.program.ad}${s.aday ? ` (${s.aday.ad})` : ""}`,
      aciklama: `${s.program.nereye}. Hak Cüzdanı'nda durumunuzu yeniden kontrol edin.`,
    });
  }
  return olaylar.sort((a, b) => a.tarih - b.tarih);
}

/** Olayları .ics metnine çevirir. Her olay tüm gün sürer, 3 gün önce hatırlatır. */
export function icsUret(olaylar, simdi = new Date()) {
  const damga = simdi.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const satirlar = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Hak Cuzdani//TR", "CALSCALE:GREGORIAN"];
  for (const o of olaylar) {
    const bitis = new Date(o.tarih.getTime() + GUN_MS);
    satirlar.push(
      "BEGIN:VEVENT",
      `UID:${o.uid}@hak-cuzdani`,
      `DTSTAMP:${damga}`,
      `DTSTART;VALUE=DATE:${icsTarih(o.tarih)}`,
      `DTEND;VALUE=DATE:${icsTarih(bitis)}`,
      `SUMMARY:${kacis(o.baslik)}`,
      `DESCRIPTION:${kacis(o.aciklama)}`,
      "BEGIN:VALARM",
      "TRIGGER:-P3D",
      "ACTION:DISPLAY",
      `DESCRIPTION:${kacis(o.baslik)}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  satirlar.push("END:VCALENDAR");
  return satirlar.join("\r\n") + "\r\n";
}
