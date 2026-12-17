// Destek programları bildirimsel (declarative) olarak tanımlanır.
// Her koşul: { aciklama, kesin, kontrol(ctx) → true | false | null }
//   kesin: true  → mevzuattaki açık şart; sağlanmazsa program "uygun değil".
//   kesin: false → genel ölçüt; kurum (ör. vakıf heyeti) istisna yapabilir.
//   null         → bu koşulu değerlendirecek bilgi profilde yok ("bilgi eksik").
// ctx = { hane, aday, hesap, p (parametreler), e (eşikler) }

import { tl } from "./bicim.js";

const bilinmiyor = (x) => x === undefined || x === null || x === "";

const vatandas = {
  aciklama: "T.C. vatandaşı",
  kesin: true,
  kontrol: ({ aday }) => (bilinmiyor(aday.vatandas) ? null : aday.vatandas === true),
};

const aylikAlmiyor = {
  aciklama: "Herhangi bir sosyal güvenlik kurumundan aylık almıyor",
  kesin: true,
  kontrol: ({ aday }) =>
    bilinmiyor(aday.sosyalGuvence) ? null : aday.sosyalGuvence !== "emekli" && !aday.aylikBaglanmis,
};

const kisiBasiAltinda = (esikAdi, esikEtiketi, kesin = true) => ({
  aciklama: `Hanede kişi başı aylık gelir ${esikEtiketi} altında`,
  kesin,
  kontrol: ({ hesap, e }) => (hesap.gelirBilinmiyor ? null : hesap.kisiBasiGelir < e[esikAdi]),
  detay: ({ hesap, e }) =>
    hesap.gelirBilinmiyor
      ? "Hanedeki herkesin aylık gelirini girin."
      : `${tl(hesap.kisiBasiGelir)} / eşik ${tl(e[esikAdi])}`,
});

const HANE_TEMEL = [
  { tur: "nufusKayit", kimin: "hane" },
  { tur: "yerlesimYeri", kimin: "hane" },
  { tur: "malVarligi", kimin: "hane" },
];

const OKUL_KADEMELERI = ["ilkokul", "ortaokul", "lise"];

// Dilekçenin hitap satırı (muhatap kurum). İlçe/il bilinmiyorsa boşluk bırakılır.
const SYDV = (h) => `${h.ilce || "……"} Sosyal Yardımlaşma ve Dayanışma Vakfı Başkanlığına`;
const IL_MUDURLUGU = (h) => `${h.il || "……"} Aile ve Sosyal Hizmetler İl Müdürlüğüne`;
const KYK = () => "Yükseköğrenim Kredi ve Yurtlar Kurumu Genel Müdürlüğüne";

export const PROGRAMLAR = [
  {
    id: "gss-gelir-testi",
    muhatap: SYDV,
    ad: "GSS primini devletin ödemesi (gelir testi)",
    kurum: "SGK · Sosyal Yardımlaşma ve Dayanışma Vakfı (SYDV)",
    kapsam: "hane",
    kosullar: [
      {
        aciklama: "Hanede sağlık güvencesi olmayan en az bir kişi var",
        kesin: true,
        kontrol: ({ hane }) =>
          hane.uyeler.some((u) => bilinmiyor(u.sosyalGuvence))
            ? hane.uyeler.some((u) => u.sosyalGuvence === "yok") || null
            : hane.uyeler.some((u) => u.sosyalGuvence === "yok"),
      },
      kisiBasiAltinda("gssGelirTesti", "brüt asgari ücretin 1/3'ü"),
    ],
    tutar: ({ p }) => `Kişi başı aylık ${tl(p.gssPrimiAylik)} GSS primi devlet tarafından ödenir`,
    belgeler: [...HANE_TEMEL, { tur: "gelirBelgesi", kimin: "hane" }],
    nereye: "İkamet ettiğiniz ilçedeki SYDV'ye gelir testi başvurusu",
    yenilemeAy: 12,
    kaynak: "5510 sayılı Kanun md. 60/1-g",
  },
  {
    id: "yasli-ayligi",
    muhatap: SYDV,
    ad: "65 yaş aylığı",
    kurum: "Aile ve Sosyal Hizmetler Bakanlığı (2022 sayılı Kanun)",
    kapsam: "kisi",
    adaylar: (hane) => hane.uyeler.filter((u) => Number(u.yas) >= 65),
    kosullar: [
      { aciklama: "65 yaşını doldurmuş", kesin: true, kontrol: ({ aday }) => Number(aday.yas) >= 65 },
      vatandas,
      aylikAlmiyor,
      kisiBasiAltinda("netUcteBir", "net asgari ücretin 1/3'ü"),
    ],
    tutar: ({ p }) => `Aylık ${tl(p.yasliAyligi)}`,
    belgeler: [{ tur: "kimlik", kimin: "aday" }, { tur: "sgkTescil", kimin: "aday" }, ...HANE_TEMEL],
    nereye: "İlçe SYDV (başvuru vakıf üzerinden alınır, aylığı SGK öder)",
    yenilemeAy: 12,
    kaynak: "2022 sayılı Kanun md. 1",
  },
  {
    id: "engelli-ayligi",
    muhatap: SYDV,
    ad: "Engelli aylığı",
    kurum: "Aile ve Sosyal Hizmetler Bakanlığı (2022 sayılı Kanun)",
    kapsam: "kisi",
    adaylar: (hane) => hane.uyeler.filter((u) => Number(u.engelOrani) >= 40),
    kosullar: [
      { aciklama: "18 yaşını doldurmuş", kesin: true, kontrol: ({ aday }) => Number(aday.yas) >= 18 },
      {
        aciklama: "Sağlık kurulu raporunda engel oranı en az %40",
        kesin: true,
        kontrol: ({ aday }) => Number(aday.engelOrani) >= 40,
      },
      vatandas,
      aylikAlmiyor,
      kisiBasiAltinda("netUcteBir", "net asgari ücretin 1/3'ü"),
    ],
    tutar: ({ aday, p }) =>
      Number(aday.engelOrani) >= 70
        ? `Aylık ${tl(p.engelliAyligi70Ustu)} (%70 ve üzeri)`
        : `Aylık ${tl(p.engelliAyligi40_69)} (%40–69)`,
    belgeler: [
      { tur: "saglikRaporu", kimin: "aday" },
      { tur: "kimlik", kimin: "aday" },
      { tur: "sgkTescil", kimin: "aday" },
      ...HANE_TEMEL,
    ],
    nereye: "İlçe SYDV",
    yenilemeAy: 12,
    kaynak: "2022 sayılı Kanun md. 1",
  },
  {
    id: "evde-bakim",
    muhatap: IL_MUDURLUGU,
    ad: "Evde bakım yardımı",
    kurum: "Aile ve Sosyal Hizmetler Bakanlığı İl Müdürlüğü",
    kapsam: "kisi",
    adaylar: (hane) => hane.uyeler.filter((u) => u.agirEngelli === true),
    kosullar: [
      {
        aciklama: "Raporda \"ağır engelli\" (tam bağımlı) ibaresi var",
        kesin: true,
        kontrol: ({ aday }) => aday.agirEngelli === true,
      },
      kisiBasiAltinda("netUcteIki", "net asgari ücretin 2/3'ü"),
      {
        aciklama: "Bakımı üstlenecek başka bir hane üyesi var",
        kesin: false,
        kontrol: ({ hane }) => hane.uyeler.length >= 2,
      },
    ],
    tutar: ({ p }) => `Aylık ${tl(p.evdeBakimAyligi)} (bakımı yapan yakına)`,
    belgeler: [{ tur: "saglikRaporu", kimin: "aday" }, ...HANE_TEMEL, { tur: "gelirBelgesi", kimin: "hane" }],
    nereye: "Aile ve Sosyal Hizmetler İl Müdürlüğü (ev ziyareti yapılır)",
    yenilemeAy: 12,
    kaynak: "Evde Bakım Hizmeti Yönetmeliği",
  },
  {
    id: "sydv-periyodik",
    muhatap: SYDV,
    ad: "Periyodik sosyal yardım (gıda, yakacak, barınma)",
    kurum: "Sosyal Yardımlaşma ve Dayanışma Vakfı (SYDV)",
    kapsam: "hane",
    takdir: "Karar, hane ziyaretinden sonra vakıf mütevelli heyetince verilir.",
    kosullar: [
      kisiBasiAltinda("netUcteBir", "net asgari ücretin 1/3'ü", false),
      {
        aciklama: "Hanede kayıtlı (sigortalı) çalışan yok",
        kesin: false,
        kontrol: ({ hane }) =>
          hane.uyeler.some((u) => bilinmiyor(u.sosyalGuvence))
            ? null
            : !hane.uyeler.some((u) => u.sosyalGuvence === "calisan"),
      },
    ],
    tutar: () => "Ayni ve nakdî destek; tutar vakfın kararına göre değişir",
    belgeler: [...HANE_TEMEL, { tur: "gelirBelgesi", kimin: "hane" }, { tur: "ikamet", kimin: "hane" }],
    nereye: "İlçe SYDV",
    yenilemeAy: 6,
    kaynak: "3294 sayılı Sosyal Yardımlaşma ve Dayanışmayı Teşvik Kanunu",
  },
  {
    id: "sartli-egitim",
    muhatap: SYDV,
    ad: "Şartlı Eğitim Yardımı (ŞEY)",
    kurum: "Aile ve Sosyal Hizmetler Bakanlığı · SYDV",
    kapsam: "kisi",
    adaylar: (hane) => hane.uyeler.filter((u) => OKUL_KADEMELERI.includes(u.ogrenim)),
    kosullar: [
      {
        aciklama: "İlkokul, ortaokul veya lisede okuyor",
        kesin: true,
        kontrol: ({ aday }) => OKUL_KADEMELERI.includes(aday.ogrenim),
      },
      {
        aciklama: "Hanede kayıtlı (sigortalı) çalışan yok",
        kesin: true,
        kontrol: ({ hane }) =>
          hane.uyeler.some((u) => bilinmiyor(u.sosyalGuvence))
            ? null
            : !hane.uyeler.some((u) => u.sosyalGuvence === "calisan"),
      },
      kisiBasiAltinda("gssGelirTesti", "brüt asgari ücretin 1/3'ü"),
      {
        aciklama: "Bu ay 4 günden fazla devamsızlık yapmadı",
        kesin: true,
        kontrol: ({ aday }) =>
          bilinmiyor(aday.devamsizlikGun) ? null : Number(aday.devamsizlikGun) <= 4,
      },
    ],
    tutar: () => "Aylık; tutar sınıfa ve cinsiyete göre Bakanlık tablosundan belirlenir",
    belgeler: [
      { tur: "ogrenciBelgesi", kimin: "aday" },
      { tur: "devamDurumu", kimin: "aday" },
      { tur: "nufusKayit", kimin: "hane" },
      { tur: "yerlesimYeri", kimin: "hane" },
    ],
    nereye: "İlçe SYDV (ödeme anneye yapılır)",
    yenilemeAy: 6,
    kaynak: "ŞEY Uygulama Esasları",
  },
  {
    id: "kyk-kredi",
    muhatap: KYK,
    ad: "KYK öğrenim kredisi",
    kurum: "Gençlik ve Spor Bakanlığı (KYK)",
    kapsam: "kisi",
    adaylar: (hane) => hane.uyeler.filter((u) => u.ogrenim === "universite"),
    kosullar: [
      vatandas,
      {
        aciklama: "Önlisans/lisans örgün öğrencisi",
        kesin: true,
        kontrol: ({ aday }) =>
          aday.ogrenim !== "universite" ? false : bilinmiyor(aday.ogretimTuru) ? null : aday.ogretimTuru === "orgun",
      },
    ],
    tutar: () => "Aylık kredi; tutar her akademik yıl Bakanlıkça ilan edilir (mezuniyet sonrası geri ödenir)",
    belgeler: [{ tur: "ogrenciBelgesi", kimin: "aday" }, { tur: "kimlik", kimin: "aday" }],
    nereye: "e-Devlet › GSB Burs/Kredi Başvurusu (her yıl başvuru döneminde)",
    yenilemeAy: 12,
    kaynak: "351 sayılı Yüksek Öğrenim Kredi ve Yurtlar Kurumu Kanunu",
  },
  {
    id: "kyk-burs",
    muhatap: KYK,
    ad: "KYK bursu",
    kurum: "Gençlik ve Spor Bakanlığı (KYK)",
    kapsam: "kisi",
    adaylar: (hane) => hane.uyeler.filter((u) => u.ogrenim === "universite"),
    takdir: "Burs, hane geliri ve başarı puanlamasıyla kontenjan dahilinde verilir.",
    kosullar: [
      vatandas,
      {
        aciklama: "Önlisans/lisans örgün öğrencisi",
        kesin: true,
        kontrol: ({ aday }) =>
          aday.ogrenim !== "universite" ? false : bilinmiyor(aday.ogretimTuru) ? null : aday.ogretimTuru === "orgun",
      },
      kisiBasiAltinda("netUcteIki", "net asgari ücretin 2/3'ü (önceliklendirme ölçütü)", false),
    ],
    tutar: () => "Aylık karşılıksız burs; tutar her yıl ilan edilir",
    belgeler: [
      { tur: "ogrenciBelgesi", kimin: "aday" },
      { tur: "nufusKayit", kimin: "hane" },
      { tur: "gelirBelgesi", kimin: "hane" },
    ],
    nereye: "e-Devlet › GSB Burs/Kredi Başvurusu",
    yenilemeAy: 12,
    kaynak: "351 sayılı Kanun",
  },
  {
    id: "ornek-belediye",
    muhatap: () => "Örnek Belediye Başkanlığına",
    ad: "Örnek Belediye Öğrenci Ulaşım Kartı",
    kurgusal: true,
    kurum: "Örnek Belediye (kurgusal — belediyelerin kendi programını ekleme şablonu)",
    kapsam: "kisi",
    adaylar: (hane) => hane.uyeler.filter((u) => u.ogrenim === "universite" || u.ogrenim === "lise"),
    kosullar: [
      {
        aciklama: "Yerleşim yeri belediye sınırları içinde",
        kesin: true,
        kontrol: ({ hane }) => (bilinmiyor(hane.il) ? null : true),
      },
      kisiBasiAltinda("netUcteIki", "net asgari ücretin 2/3'ü"),
    ],
    tutar: () => "Aylık 60 ücretsiz biniş (örnek)",
    belgeler: [{ tur: "ogrenciBelgesi", kimin: "aday" }, { tur: "yerlesimYeri", kimin: "hane" }],
    nereye: "Belediye sosyal yardım işleri (örnek)",
    yenilemeAy: 6,
    kaynak: "Kurgusal",
  },
];
