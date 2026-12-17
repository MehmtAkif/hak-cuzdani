// Yıla bağlı tüm tutarlar ve eşikler tek yerde. Yeni yıl gelince yalnızca bu dosya değişir;
// kurallar (programlar.js) tutar değil, buradaki adları kullanır.
// Kaynaklar README'deki "Parametreler ve kaynaklar" tablosunda.

export const PARAMETRELER_2026 = Object.freeze({
  donem: "2026 (Temmuz–Aralık)",
  gecerlilikTarihi: "2026-07-01",
  asgariUcretBrut: 33030.0,
  asgariUcretNet: 28075.5,
  gssPrimiAylik: 1981.8, // brüt asgari ücretin %6'sı
  yasliAyligi: 7257.0, // 2022 SK, 65 yaş aylığı
  engelliAyligi40_69: 5793.3, // 2022 SK, %40–69
  engelliAyligi70Ustu: 8690.01, // 2022 SK, %70 ve üzeri
  evdeBakimAyligi: 15755.0,
});

// Eşikler parametrelerden türetilir; elle yazılmaz ki yıl değişince tutarsızlık olmasın.
export function esikler(p) {
  const yuvarla = (x) => Math.round(x * 100) / 100;
  return Object.freeze({
    gssGelirTesti: yuvarla(p.asgariUcretBrut / 3), // 11.010,00
    netUcteBir: yuvarla(p.asgariUcretNet / 3), // 9.358,50
    netUcteIki: yuvarla((p.asgariUcretNet * 2) / 3), // 18.717,00
  });
}
