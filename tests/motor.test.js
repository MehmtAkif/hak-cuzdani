// Kural motoru birim testleri — çalıştır: npm run test:birim  (node --test, bağımlılık yok)
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { degerlendir, haneHesabi, sonucuBirlestir, ozet, SONUC } from "../src/motor.js";
import { PARAMETRELER_2026, esikler } from "../src/parametreler.js";
import { ornekDurum } from "../src/ornek.js";

const BUGUN = new Date("2026-12-17T10:00:00");
const E = esikler(PARAMETRELER_2026);

// Tek kişilik/çok kişilik hane kurmak için küçük yardımcı
const kisi = (ozellikler) => ({
  id: ozellikler.id ?? "k1",
  ad: "Test",
  yakinlik: "kendisi",
  yas: 40,
  vatandas: true,
  sosyalGuvence: "yok",
  aylikGelir: 0,
  ogrenim: "yok",
  ...ozellikler,
});
const hane = (...uyeler) => ({ il: "Samsun", ilce: "Atakum", uyeler });
const bul = (sonuclar, programId, kisiId) =>
  sonuclar.find((s) => s.program.id === programId && (kisiId ? s.aday?.id === kisiId : true));

describe("parametreler ve eşikler", () => {
  test("2026 eşikleri asgari ücretten doğru türetilir", () => {
    assert.equal(E.gssGelirTesti, 11010); // 33.030 / 3
    assert.equal(E.netUcteBir, 9358.5); // 28.075,50 / 3
    assert.equal(E.netUcteIki, 18717); // 28.075,50 × 2/3
  });

  test("parametre nesnesi değiştirilemez (yanlışlıkla eşik ezilmesin)", () => {
    assert.throws(() => {
      "use strict";
      PARAMETRELER_2026.asgariUcretNet = 1;
    }, TypeError);
  });
});

describe("hane hesabı", () => {
  test("kişi başı gelir = toplam / üye sayısı", () => {
    const h = haneHesabi(hane(kisi({ id: "a", aylikGelir: 12000 }), kisi({ id: "b", aylikGelir: 3000 }), kisi({ id: "c" })));
    assert.deepEqual(h, { uyeSayisi: 3, toplamGelir: 15000, kisiBasiGelir: 5000, gelirBilinmiyor: false });
  });

  test("bir üyenin geliri boşsa hesap 'bilinmiyor' olur, sıfır sayılmaz", () => {
    const h = haneHesabi(hane(kisi({ id: "a", aylikGelir: 12000 }), kisi({ id: "b", aylikGelir: "" })));
    assert.equal(h.gelirBilinmiyor, true);
    assert.equal(h.kisiBasiGelir, null);
  });

  test("boş hane bölme hatası vermez", () => {
    assert.equal(haneHesabi(hane()).gelirBilinmiyor, true);
  });
});

describe("sonuç birleştirme", () => {
  const k = (durum, kesin = true) => ({ durum, kesin });
  test("bir kesin şart sağlanmıyorsa uygun değil (bilinmeyen olsa bile)", () => {
    assert.equal(sonucuBirlestir([k(true), k(false), k(null)], false), SONUC.DEGIL);
  });
  test("şart bilinmiyorsa bilgi eksik", () => {
    assert.equal(sonucuBirlestir([k(true), k(null)], false), SONUC.EKSIK_BILGI);
  });
  test("hepsi sağlanıyor ama kurum takdiri varsa olası", () => {
    assert.equal(sonucuBirlestir([k(true)], true), SONUC.OLASI);
    assert.equal(sonucuBirlestir([k(true), k(true, false)], false), SONUC.OLASI);
  });
  test("hepsi kesin ve sağlanıyorsa uygun", () => {
    assert.equal(sonucuBirlestir([k(true), k(true)], false), SONUC.UYGUN);
  });
});

describe("GSS gelir testi — sınır değerler", () => {
  // Tek kişilik hanede kişi başı gelir = kendi geliri. Eşik "altında" olmalı (eşit değil).
  const gss = (gelir) => bul(degerlendir(hane(kisi({ aylikGelir: gelir })), [], { bugun: BUGUN }), "gss-gelir-testi");

  test("eşiğin 1 kuruş altı → uygun", () => assert.equal(gss(11009.99).sonuc, SONUC.UYGUN));
  test("tam eşik → uygun değil", () => assert.equal(gss(11010).sonuc, SONUC.DEGIL));
  test("eşiğin üstü → uygun değil", () => assert.equal(gss(20000).sonuc, SONUC.DEGIL));
  test("sağlık güvencesi olan tek kişi → uygun değil", () => {
    const s = bul(degerlendir(hane(kisi({ sosyalGuvence: "calisan" })), [], { bugun: BUGUN }), "gss-gelir-testi");
    assert.equal(s.sonuc, SONUC.DEGIL);
  });
  test("gerekçe metni tutarı ve eşiği gösterir", () => {
    const s = gss(3000);
    assert.match(s.kosullar[1].detay, /3\.000,00 TL \/ eşik 11\.010,00 TL/);
  });
});

describe("65 yaş aylığı", () => {
  const yasli = (ozellik, digerleri = []) =>
    bul(degerlendir(hane(kisi({ id: "y", ...ozellik }), ...digerleri), [], { bugun: BUGUN }), "yasli-ayligi", "y");

  test("64 yaşındaki kişi aday bile değildir", () => assert.equal(yasli({ yas: 64 }), undefined));
  test("65 yaş, güvencesiz, gelirsiz → uygun ve tutar 7.257 TL", () => {
    const s = yasli({ yas: 65 });
    assert.equal(s.sonuc, SONUC.UYGUN);
    assert.equal(s.tutar, "Aylık 7.257,00 TL");
  });
  test("emekli aylığı alan → uygun değil", () => assert.equal(yasli({ yas: 70, sosyalGuvence: "emekli" }).sonuc, SONUC.DEGIL));
  test("vatandaş değil → uygun değil", () => assert.equal(yasli({ yas: 70, vatandas: false }).sonuc, SONUC.DEGIL));
  test("hanenin kişi başı geliri eşik üstü → uygun değil", () => {
    const calisan = kisi({ id: "c", yakinlik: "cocuk", aylikGelir: 30000, sosyalGuvence: "calisan" });
    assert.equal(yasli({ yas: 70, yakinlik: "ebeveyn" }, [calisan]).sonuc, SONUC.DEGIL); // 15.000 > 9.358,50
  });
});

describe("engelli aylığı", () => {
  const engelli = (ozellik) =>
    bul(degerlendir(hane(kisi({ id: "e", ...ozellik })), [], { bugun: BUGUN }), "engelli-ayligi", "e");

  test("%39 → aday değil", () => assert.equal(engelli({ engelOrani: 39 }), undefined));
  test("%40 → uygun, %40–69 tutarı", () => {
    const s = engelli({ engelOrani: 40 });
    assert.equal(s.sonuc, SONUC.UYGUN);
    assert.match(s.tutar, /5\.793,30 TL/);
  });
  test("%70 → üst kademe tutarı", () => assert.match(engelli({ engelOrani: 70 }).tutar, /8\.690,01 TL/));
  test("18 yaş altı → uygun değil", () => assert.equal(engelli({ engelOrani: 60, yas: 17 }).sonuc, SONUC.DEGIL));
});

describe("evde bakım", () => {
  test("ağır engelli, kişi başı net/3 ile 2/3 arasında → yine uygun (eşik 2/3)", () => {
    const h = hane(
      kisi({ id: "b", aylikGelir: 30000, sosyalGuvence: "calisan" }),
      kisi({ id: "a", yakinlik: "ebeveyn", yas: 80, agirEngelli: true, engelOrani: 90 }),
    ); // kişi başı 15.000: 9.358,50 < 15.000 < 18.717
    const sonuclar = degerlendir(h, [], { bugun: BUGUN });
    assert.equal(bul(sonuclar, "evde-bakim", "a").sonuc, SONUC.OLASI); // bakıcı ölçütü "genel ölçüt"
    assert.equal(bul(sonuclar, "engelli-ayligi", "a").sonuc, SONUC.DEGIL); // engelli aylığı eşiği aşıldı
  });
});

describe("Şartlı Eğitim Yardımı", () => {
  const sey = (devamsizlikGun, ebeveynGuvence = "yok") => {
    const h = hane(
      kisi({ id: "anne", sosyalGuvence: ebeveynGuvence, aylikGelir: 8000 }),
      kisi({ id: "cocuk", yakinlik: "cocuk", yas: 10, ogrenim: "ilkokul", devamsizlikGun, sosyalGuvence: "bakmakla" }),
    );
    return bul(degerlendir(h, [], { bugun: BUGUN }), "sartli-egitim", "cocuk");
  };
  test("4 gün devamsızlık → uygun", () => assert.equal(sey(4).sonuc, SONUC.UYGUN));
  test("5 gün devamsızlık → uygun değil", () => assert.equal(sey(5).sonuc, SONUC.DEGIL));
  test("devamsızlık bilinmiyor → bilgi eksik", () => assert.equal(sey(undefined).sonuc, SONUC.EKSIK_BILGI));
  test("hanede sigortalı çalışan var → uygun değil", () => assert.equal(sey(0, "calisan").sonuc, SONUC.DEGIL));
});

describe("KYK", () => {
  test("açık öğretim öğrencisi kredi için uygun değil", () => {
    const h = hane(kisi({ id: "o", ogrenim: "universite", ogretimTuru: "acik", yas: 20 }));
    assert.equal(bul(degerlendir(h, [], { bugun: BUGUN }), "kyk-kredi", "o").sonuc, SONUC.DEGIL);
  });
  test("burs her zaman en iyi ihtimalle 'olası' (kontenjan ve puanlama)", () => {
    const h = hane(kisi({ id: "o", ogrenim: "universite", ogretimTuru: "orgun", yas: 20 }));
    assert.equal(bul(degerlendir(h, [], { bugun: BUGUN }), "kyk-burs", "o").sonuc, SONUC.OLASI);
  });
});

describe("belge kontrolü", () => {
  test("hane belgesi kime eklenmiş olursa olsun hane için sayılır; kişisel belge yalnız sahibine", () => {
    const h = hane(kisi({ id: "y", yas: 70 }), kisi({ id: "z", yakinlik: "es", yas: 68 }));
    const cuzdan = [
      { id: "1", tur: "nufusKayit", kisiId: null, belgeTarihi: "2026-12-10" },
      { id: "2", tur: "kimlik", kisiId: "y", belgeTarihi: "2020-01-01", bitisTarihi: "2030-01-01" },
    ];
    const sonuclar = degerlendir(h, cuzdan, { bugun: BUGUN });
    const y = bul(sonuclar, "yasli-ayligi", "y").belgeler;
    const z = bul(sonuclar, "yasli-ayligi", "z").belgeler;
    assert.ok(y.tamam.some((b) => b.tur === "kimlik"));
    assert.ok(z.eksik.some((b) => b.tur === "kimlik"));
    assert.ok(z.tamam.some((b) => b.tur === "nufusKayit"));
  });

  test("31 günlük e-Devlet belgesi 'eski' listesine düşer", () => {
    const h = hane(kisi({ id: "y", yas: 70 }));
    const cuzdan = [{ id: "1", tur: "nufusKayit", kisiId: null, belgeTarihi: "2026-11-16" }];
    const s = bul(degerlendir(h, cuzdan, { bugun: BUGUN }), "yasli-ayligi", "y");
    assert.ok(s.belgeler.eski.some((b) => b.tur === "nufusKayit" && b.durum === "eskimis"));
  });
});

describe("örnek hane (sunumdaki senaryo)", () => {
  const { hane: h, cuzdan } = ornekDurum(BUGUN);
  const sonuclar = degerlendir(h, cuzdan, { bugun: BUGUN });

  test("özet sayıları sabit kalır (regresyon)", () => {
    assert.deepEqual(ozet(sonuclar), { uygun: 5, olasi: 2, eksikBilgi: 0, degil: 1, eksikBelge: 8 });
  });
  test("sonuçlar en umutludan en umutsuza sıralanır", () => {
    const sira = sonuclar.map((s) => s.sonuc);
    const beklenen = [...sira].sort((a, b) => ["uygun", "olasi", "eksikBilgi", "degil"].indexOf(a) - ["uygun", "olasi", "eksikBilgi", "degil"].indexOf(b));
    assert.deepEqual(sira, beklenen);
  });
  test("12 yaşındaki engelli çocuk engelli aylığı alamaz ama ŞEY'e uygundur", () => {
    assert.equal(bul(sonuclar, "engelli-ayligi", "u4").sonuc, SONUC.DEGIL);
    assert.equal(bul(sonuclar, "sartli-egitim", "u4").sonuc, SONUC.UYGUN);
  });
});

describe("program tanımlarının bütünlüğü", async () => {
  const { PROGRAMLAR } = await import("../src/programlar.js");
  const { BELGE_TURLERI } = await import("../src/belgeler.js");

  test("program kimlikleri benzersiz", () => {
    const idler = PROGRAMLAR.map((p) => p.id);
    assert.equal(new Set(idler).size, idler.length);
  });
  for (const p of PROGRAMLAR) {
    test(`${p.id}: dilekçe muhatabı, kaynak ve bilinen belge türleri var`, () => {
      assert.match(p.muhatap({ il: "Samsun", ilce: "Atakum" }), /(na|ne)$/); // "…Başkanlığına" / "…Müdürlüğüne"
      assert.ok(p.kaynak, "dayanak/kaynak boş olamaz");
      for (const b of p.belgeler) assert.ok(BELGE_TURLERI[b.tur], `bilinmeyen belge türü: ${b.tur}`);
      if (p.kapsam === "kisi") assert.equal(typeof p.adaylar, "function");
    });
  }
});
