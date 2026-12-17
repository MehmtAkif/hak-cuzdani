// Belge tazeliği ve takvim (.ics) birim testleri
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { belgeDurumu, gunNo } from "../src/belgeler.js";
import { hatirlaticilar, icsUret } from "../src/takvim.js";
import { degerlendir } from "../src/motor.js";
import { ornekDurum } from "../src/ornek.js";

const BUGUN = new Date("2026-12-17T23:30:00"); // gece yarısına yakın: saat dilimi kayması olmamalı

describe("belge durumu", () => {
  const nufus = (belgeTarihi) => belgeDurumu({ tur: "nufusKayit", belgeTarihi }, BUGUN);

  test("bugün alınan belge 30 gün geçerli", () => assert.deepEqual(nufus("2026-12-17"), { durum: "gecerli", kalanGun: 30, sonTarih: "2027-01-16" }));
  test("son gün hâlâ kullanılabilir (yakında dolacak)", () => assert.equal(nufus("2026-11-17").durum, "yakindaDolacak"));
  test("31. gün eskimiş", () => assert.deepEqual(nufus("2026-11-16"), { durum: "eskimis", kalanGun: -1, sonTarih: "2026-12-16" }));

  test("bitiş tarihi tazelikten önce gelirse o kullanılır", () => {
    const d = belgeDurumu({ tur: "kimlik", belgeTarihi: "2016-01-01", bitisTarihi: "2026-12-20" }, BUGUN);
    assert.deepEqual(d, { durum: "yakindaDolacak", kalanGun: 3, sonTarih: "2026-12-20" });
  });
  test("bitişi geçmiş kimlik süresi dolmuş", () => {
    assert.equal(belgeDurumu({ tur: "kimlik", belgeTarihi: "2016-01-01", bitisTarihi: "2026-12-16" }, BUGUN).durum, "suresiDolmus");
  });
  test("tazeliği ve bitişi olmayan belge hep geçerli", () => {
    assert.deepEqual(belgeDurumu({ tur: "ikamet", belgeTarihi: "2020-05-05" }, BUGUN), { durum: "gecerli", kalanGun: null, sonTarih: null });
  });
  test("belgeye özel tazelik türün varsayılanını ezer", () => {
    assert.equal(belgeDurumu({ tur: "nufusKayit", belgeTarihi: "2026-12-07", tazelikGun: 7 }, BUGUN).durum, "eskimis");
  });
  test("bilinmeyen tür hata verir", () => assert.throws(() => belgeDurumu({ tur: "yok" }, BUGUN), /Bilinmeyen/));
  test("gunNo metin ve Date için aynı günü verir", () => assert.equal(gunNo("2026-12-17"), gunNo(BUGUN)));
});

describe("takvim", () => {
  const { hane, cuzdan } = ornekDurum(BUGUN);
  const sonuclar = degerlendir(hane, cuzdan, { bugun: BUGUN });
  const olaylar = hatirlaticilar(sonuclar, cuzdan, BUGUN);

  test("eskimiş belge için hatırlatma kurulmaz, geçerliler için kurulur", () => {
    const uidler = olaylar.map((o) => o.uid);
    assert.ok(!uidler.includes("belge-b2")); // ikametgâh 41 günlük → eskimiş
    assert.ok(uidler.includes("belge-b4")); // kimlik 20 gün sonra bitiyor
  });
  test("kimlik hatırlatması tam bitiş gününe düşer", () => {
    const kimlik = olaylar.find((o) => o.uid === "belge-b4");
    assert.equal(kimlik.tarih.toISOString().slice(0, 10), cuzdan.find((b) => b.id === "b4").bitisTarihi);
  });
  test("uygun olmayan programlar takvime girmez", () => {
    assert.ok(!olaylar.some((o) => o.uid.startsWith("program-engelli-ayligi")));
  });
  test("olaylar tarihe göre sıralı", () => {
    for (let i = 1; i < olaylar.length; i++) assert.ok(olaylar[i - 1].tarih <= olaylar[i].tarih);
  });

  test("ICS dosyası RFC 5545 iskeletine uyar", () => {
    const ics = icsUret(olaylar, BUGUN);
    assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
    assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
    assert.equal(ics.match(/BEGIN:VEVENT/g).length, olaylar.length);
    assert.equal(ics.match(/TRIGGER:-P3D/g).length, olaylar.length);
    assert.ok(!/[^\r]\n/.test(ics), "satır sonları CRLF olmalı");
  });
  test("ICS metin alanlarında virgül ve noktalı virgül kaçışlanır", () => {
    const ics = icsUret([{ uid: "x", tarih: new Date("2027-01-01T00:00:00Z"), baslik: "a, b; c", aciklama: "d\ne" }], BUGUN);
    assert.match(ics, /SUMMARY:a\\, b\\; c/);
    assert.match(ics, /DESCRIPTION:d\\ne/);
    assert.match(ics, /DTSTART;VALUE=DATE:20270101/);
  });
});
