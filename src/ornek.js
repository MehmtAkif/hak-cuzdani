// Sunum ve testler için örnek hane: kurgusal kişiler, gerçek kurallar.
const GUN_MS = 24 * 60 * 60 * 1000;
const once = (bugun, gun) => new Date(bugun.getTime() - gun * GUN_MS).toISOString().slice(0, 10);
const sonra = (bugun, gun) => new Date(bugun.getTime() + gun * GUN_MS).toISOString().slice(0, 10);

export function ornekDurum(bugun = new Date()) {
  return {
    hane: {
      il: "Samsun",
      ilce: "İlkadım",
      uyeler: [
        { id: "u1", ad: "Ayşe Yılmaz", yakinlik: "kendisi", yas: 44, vatandas: true, sosyalGuvence: "yok", aylikGelir: 12000, ogrenim: "yok" },
        { id: "u2", ad: "Hasan Yılmaz", yakinlik: "baba", yas: 71, vatandas: true, sosyalGuvence: "yok", aylikGelir: 0, ogrenim: "yok" },
        { id: "u3", ad: "Elif Yılmaz", yakinlik: "cocuk", yas: 19, vatandas: true, sosyalGuvence: "bakmakla", aylikGelir: 0, ogrenim: "universite", ogretimTuru: "orgun" },
        { id: "u4", ad: "Can Yılmaz", yakinlik: "cocuk", yas: 12, vatandas: true, sosyalGuvence: "bakmakla", aylikGelir: 0, ogrenim: "ortaokul", devamsizlikGun: 1, engelOrani: 50 },
      ],
    },
    cuzdan: [
      { id: "b1", tur: "nufusKayit", kisiId: null, belgeTarihi: once(bugun, 5), barkod: "NVI-ORNEK-0001" },
      { id: "b2", tur: "yerlesimYeri", kisiId: null, belgeTarihi: once(bugun, 41), barkod: "NVI-ORNEK-0002" },
      { id: "b3", tur: "ogrenciBelgesi", kisiId: "u3", belgeTarihi: once(bugun, 2) },
      { id: "b4", tur: "kimlik", kisiId: "u2", belgeTarihi: "2021-03-10", bitisTarihi: sonra(bugun, 20) },
      { id: "b5", tur: "saglikRaporu", kisiId: "u4", belgeTarihi: "2025-02-01", bitisTarihi: sonra(bugun, 400) },
    ],
  };
}
