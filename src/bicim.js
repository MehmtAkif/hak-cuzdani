const TL = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 9358.5 → "9.358,50 TL" */
export function tl(sayi) {
  return `${TL.format(sayi)} TL`;
}

/** Date → "17 Aralık 2026" */
export function tarih(d) {
  // "YYYY-MM-DD" metnini öğlen saatiyle okuyoruz ki hiçbir saat diliminde bir önceki güne kaymasın.
  const t = typeof d === "string" && d.length === 10 ? new Date(`${d}T12:00:00`) : new Date(d);
  return t.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}
