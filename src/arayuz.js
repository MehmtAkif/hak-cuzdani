import { degerlendir, ozet, haneHesabi, SONUC } from "./motor.js";
import { PARAMETRELER_2026, esikler } from "./parametreler.js";
import { BELGE_TURLERI, belgeDurumu } from "./belgeler.js";
import { hatirlaticilar, icsUret } from "./takvim.js";
import { tl, tarih } from "./bicim.js";
import * as depo from "./depo.js";
import { ornekDurum } from "./ornek.js";

const $ = (s, kok = document) => kok.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const YAKINLIK = { kendisi: "Kendisi (başvuran)", es: "Eşi", cocuk: "Çocuğu", anne: "Annesi", baba: "Babası", kardes: "Kardeşi", diger: "Diğer" };
// Dilekçede birinci ağızdan: "Babam Hasan Yılmaz adına …"
const YAKINLIK_BENIM = { es: "eşim", cocuk: "çocuğum", anne: "annem", baba: "babam", kardes: "kardeşim", diger: "yakınım" };
const buyukBasla = (s) => s.charAt(0).toLocaleUpperCase("tr-TR") + s.slice(1);
const GUVENCE = {
  yok: "Sağlık güvencesi yok",
  calisan: "Sigortalı çalışıyor",
  emekli: "Emekli / aylık alıyor",
  bakmakla: "Başkasının üzerinden (bakmakla yükümlü)",
  gssDevlet: "GSS primini devlet ödüyor",
};
const OGRENIM = { yok: "Okumuyor", okulOncesi: "Okul öncesi", ilkokul: "İlkokul", ortaokul: "Ortaokul", lise: "Lise", universite: "Üniversite" };
const SONUC_ETIKET = {
  uygun: ["Uygun görünüyor", "uygun"],
  olasi: ["Olası — kurum karar verir", "olasi"],
  eksikBilgi: ["Bilgi eksik", "eksik"],
  degil: ["Uygun değil", "degil"],
};
const BELGE_DURUM = {
  gecerli: ["Geçerli", "uygun"],
  yakindaDolacak: ["Yakında yenile", "olasi"],
  eskimis: ["Eskimiş", "degil"],
  suresiDolmus: ["Süresi dolmuş", "degil"],
};

let durum = depo.yukle();
let uygunOlmayanlariGoster = false;
const bugun = () => new Date();

function kaydetVeCiz(mesaj) {
  depo.kaydet(durum);
  ciz();
  if (mesaj) bildir(mesaj);
}

function bildir(metin) {
  const el = $("#bildirim");
  el.textContent = metin;
  el.classList.add("gorunur");
  clearTimeout(bildir.t);
  bildir.t = setTimeout(() => el.classList.remove("gorunur"), 2600);
}

const kisiAdi = (id) => durum.hane.uyeler.find((u) => u.id === id)?.ad ?? "Hane";

// ---------------------------------------------------------------- Görünümler

function haklarGorunumu() {
  if (!durum.hane.uyeler.length) return karsilama();
  const sonuclar = degerlendir(durum.hane, durum.cuzdan, { bugun: bugun() });
  const o = ozet(sonuclar);
  const gosterilen = uygunOlmayanlariGoster ? sonuclar : sonuclar.filter((s) => s.sonuc !== SONUC.DEGIL);
  return `
    <section class="ozet" data-cy="ozet">
      <div class="ozet-ana">
        <strong data-cy="ozet-uygun">${o.uygun}</strong>
        <span>destek için<br>uygun görünüyorsunuz</span>
      </div>
      <ul class="ozet-yan">
        <li><b data-cy="ozet-olasi">${o.olasi}</b> olası (kurum takdirinde)</li>
        <li><b>${o.eksikBilgi}</b> için bilgi eksik</li>
        <li><b data-cy="ozet-eksik-belge">${o.eksikBelge}</b> belge eksik veya eskimiş</li>
      </ul>
    </section>
    <div class="arac-cubugu">
      <h1>Haklarım</h1>
      <label class="anahtar"><input type="checkbox" data-eylem="degil-goster" ${uygunOlmayanlariGoster ? "checked" : ""} data-cy="degil-goster"> Uygun olmayanları da göster (${o.degil})</label>
    </div>
    <div class="kartlar">${gosterilen.map(sonucKarti).join("")}</div>`;
}

function karsilama() {
  return `
    <section class="karsilama">
      <h1>Belgeni bir kez kanıtla,<br>hakkını kaçırma.</h1>
      <p>Hanenizi bir kez tanımlayın. Hak Cüzdanı; 65 yaş aylığı, engelli aylığı, evde bakım, GSS gelir testi,
        Şartlı Eğitim Yardımı ve KYK gibi programlara uygunluğunuzu <b>gerekçesiyle</b> hesaplar, eksik belgeleri gösterir
        ve başvuru dosyanızı hazırlar.</p>
      <div class="dugmeler">
        <a class="dugme birincil" href="#hane" data-cy="baslat">Hanemi tanımla</a>
        <button type="button" class="dugme" data-eylem="ornek-yukle" data-cy="ornek-yukle">Örnek haneyle dene</button>
      </div>
      <ul class="ozellikler">
        <li><b>Tek profil.</b> Her kurum için aynı bilgileri baştan yazmayın.</li>
        <li><b>Gerekçeli sonuç.</b> "Kişi başı 3.000 TL / eşik 9.358,50 TL" gibi, neden uygun olduğunuzu görün.</li>
        <li><b>Belge cüzdanı.</b> e-Devlet belgelerinin tazeliğini takip eder, eskiyince uyarır.</li>
        <li><b>Cihazda kalır.</b> Hiçbir veri sunucuya gitmez (KVKK).</li>
      </ul>
    </section>`;
}

function sonucKarti(s) {
  const [etiket, sinif] = SONUC_ETIKET[s.sonuc];
  const isaret = (d) => (d === true ? "✓" : d === false ? "✗" : "?");
  const eksikSay = s.belgeler.eksik.length + s.belgeler.eski.length;
  return `
    <article class="kart ${sinif}" data-cy="sonuc" data-program="${s.program.id}" data-sonuc="${s.sonuc}">
      <header>
        <div>
          <h2>${esc(s.program.ad)}${s.program.kurgusal ? ' <span class="rozet kurgusal">kurgusal örnek</span>' : ""}</h2>
          <p class="kurum">${esc(s.program.kurum)}</p>
        </div>
        <span class="rozet ${sinif}" data-cy="sonuc-etiket">${etiket}</span>
      </header>
      ${s.aday ? `<p class="kisi">Kimin için: <b>${esc(s.aday.ad)}</b></p>` : ""}
      <p class="tutar">${esc(s.tutar)}</p>
      <ul class="kosullar">
        ${s.kosullar
          .map(
            (k) => `<li class="k-${String(k.durum)}"><span aria-hidden="true">${isaret(k.durum)}</span>
              <span>${esc(k.aciklama)}${k.kesin ? "" : ' <em class="olcut">genel ölçüt</em>'}${k.detay ? `<small>${esc(k.detay)}</small>` : ""}</span></li>`,
          )
          .join("")}
      </ul>
      ${s.program.takdir ? `<p class="takdir">${esc(s.program.takdir)}</p>` : ""}
      ${
        s.sonuc === SONUC.DEGIL
          ? ""
          : `<details class="belge-ozet" ${eksikSay ? "open" : ""}>
        <summary>Belgeler: ${s.belgeler.tamam.length}/${s.program.belgeler.length} hazır</summary>
        <ul>
          ${s.belgeler.tamam.map((b) => `<li class="k-true">✓ ${esc(b.ad)}</li>`).join("")}
          ${s.belgeler.eski.map((b) => `<li class="k-false">⟳ ${esc(b.ad)} — yenilenmeli</li>`).join("")}
          ${s.belgeler.eksik
            .map(
              (b) =>
                `<li class="k-null">＋ ${esc(b.ad)} <button type="button" class="baglanti" data-eylem="belge-ekle" data-tur="${b.tur}" data-kisi="${b.kimin === "hane" ? "" : s.aday?.id ?? ""}" data-cy="eksik-belge-ekle">ekle</button></li>`,
            )
            .join("")}
        </ul>
      </details>
      <footer><p class="nereye">Başvuru: ${esc(s.program.nereye)}</p>
        <button type="button" class="dugme kucuk" data-eylem="dosya" data-anahtar="${s.anahtar}" data-cy="basvuru-dosyasi">Başvuru dosyası</button></footer>`
      }
    </article>`;
}

function haneGorunumu() {
  const h = haneHesabi(durum.hane);
  const e = esikler(PARAMETRELER_2026);
  const satir = (ad, esik) => {
    const alti = h.gelirBilinmiyor ? null : h.kisiBasiGelir < esik;
    return `<tr><td>${ad}</td><td>${tl(esik)}</td><td class="k-${String(alti)}">${alti == null ? "?" : alti ? "✓ altında" : "✗ üstünde"}</td></tr>`;
  };
  return `
    <div class="arac-cubugu"><h1>Hanem</h1>
      <button type="button" class="dugme birincil" data-eylem="uye-ekle" data-cy="uye-ekle">+ Kişi ekle</button></div>
    <form class="satir-form" data-form="adres">
      <label>İl<input name="il" value="${esc(durum.hane.il)}" placeholder="ör. Samsun" data-cy="il"></label>
      <label>İlçe<input name="ilce" value="${esc(durum.hane.ilce)}" placeholder="ör. İlkadım"></label>
    </form>
    ${
      durum.hane.uyeler.length
        ? `<ul class="uyeler">${durum.hane.uyeler
            .map(
              (u) => `<li data-cy="uye">
          <div><b>${esc(u.ad)}</b> <span class="soluk">${esc(YAKINLIK[u.yakinlik] ?? "")} · ${esc(u.yas)} yaş</span><br>
          <small>${esc(GUVENCE[u.sosyalGuvence] ?? "Güvence bilinmiyor")} · ${u.aylikGelir === "" || u.aylikGelir == null ? "gelir girilmedi" : tl(Number(u.aylikGelir)) + "/ay"}
          ${u.ogrenim && u.ogrenim !== "yok" ? ` · ${esc(OGRENIM[u.ogrenim])}` : ""}${Number(u.engelOrani) > 0 ? ` · engel %${esc(u.engelOrani)}` : ""}</small></div>
          <div class="satir-dugmeler"><button type="button" class="baglanti" data-eylem="uye-duzenle" data-id="${u.id}">Düzenle</button>
          <button type="button" class="baglanti tehlike" data-eylem="uye-sil" data-id="${u.id}">Sil</button></div></li>`,
            )
            .join("")}</ul>`
        : `<p class="bos">Henüz kimse yok. Önce kendinizi ekleyin, sonra hanenizdeki herkesi.</p>`
    }
    <section class="hesap" data-cy="hane-hesap">
      <h2>Hane gelir hesabı</h2>
      <p>${h.uyeSayisi} kişi · toplam ${h.gelirBilinmiyor ? "?" : tl(h.toplamGelir)} · <b>kişi başı <span data-cy="kisi-basi">${h.gelirBilinmiyor ? "?" : tl(h.kisiBasiGelir)}</span></b></p>
      <table><thead><tr><th>Eşik (${esc(PARAMETRELER_2026.donem)})</th><th>Tutar</th><th>Durumunuz</th></tr></thead><tbody>
        ${satir("Brüt asgari ücretin 1/3'ü (GSS, ŞEY)", e.gssGelirTesti)}
        ${satir("Net asgari ücretin 1/3'ü (2022 aylıkları, SYDV)", e.netUcteBir)}
        ${satir("Net asgari ücretin 2/3'ü (evde bakım)", e.netUcteIki)}
      </tbody></table>
      <p class="soluk">Hesap sadeleştirilmiştir: kurumlar bazı gelirleri (ör. bazı sosyal yardımlar) hane gelirine katmayabilir.</p>
    </section>`;
}

function cuzdanGorunumu() {
  const b = bugun();
  const kartlar = durum.cuzdan
    .map((x) => ({ x, d: belgeDurumu(x, b) }))
    .sort((a, c) => (a.d.kalanGun ?? 9e9) - (c.d.kalanGun ?? 9e9))
    .map(({ x, d }) => {
      const tur = BELGE_TURLERI[x.tur];
      const [etiket, sinif] = BELGE_DURUM[d.durum];
      const kalan =
        d.kalanGun == null ? "" : d.kalanGun < 0 ? `${-d.kalanGun} gün önce ${d.durum === "eskimis" ? "eskidi" : "doldu"}` : `son gün ${tarih(d.sonTarih)} · ${d.kalanGun} gün`;
      return `<li class="belge ${sinif}" data-cy="belge" data-tur="${x.tur}">
        <div><b>${esc(tur.ad)}</b> <span class="soluk">· ${esc(x.kisiId ? kisiAdi(x.kisiId) : "Hane")}</span><br>
          <small>Belge tarihi ${x.belgeTarihi ? tarih(x.belgeTarihi) : "?"}${x.bitisTarihi ? ` · bitiş ${tarih(x.bitisTarihi)}` : ""}${x.barkod ? ` · barkod ${esc(x.barkod)}` : ""}</small><br>
          <small class="soluk">${esc(tur.nereden)}</small></div>
        <div class="belge-sag"><span class="rozet ${sinif}" data-cy="belge-durum">${etiket}</span><small>${kalan}</small>
          <div class="satir-dugmeler">${x.dosyaVar ? `<button type="button" class="baglanti" data-eylem="dosya-ac" data-id="${x.id}">Aç</button>` : ""}
          <button type="button" class="baglanti" data-eylem="belge-duzenle" data-id="${x.id}">Düzenle</button>
          <button type="button" class="baglanti tehlike" data-eylem="belge-sil" data-id="${x.id}">Sil</button></div></div></li>`;
    });
  return `
    <div class="arac-cubugu"><h1>Belge cüzdanı</h1>
      <button type="button" class="dugme birincil" data-eylem="belge-ekle" data-cy="belge-ekle">+ Belge ekle</button></div>
    <p class="soluk">Bir belgeyi bir kez ekleyin; her başvuruda yeniden kullanılır. e-Devlet barkodlu belgeler genelde 30 gün içinde istenir,
      eskiyince burada uyarı görürsünüz. Dosyalar yalnızca bu tarayıcıda saklanır.</p>
    ${kartlar.length ? `<ul class="belgeler">${kartlar.join("")}</ul>` : `<p class="bos">Cüzdan boş. "Haklarım" ekranındaki eksik belgelerden de ekleyebilirsiniz.</p>`}`;
}

function takvimGorunumu() {
  const sonuclar = durum.hane.uyeler.length ? degerlendir(durum.hane, durum.cuzdan, { bugun: bugun() }) : [];
  const olaylar = hatirlaticilar(sonuclar, durum.cuzdan, bugun());
  return `
    <div class="arac-cubugu"><h1>Yenileme takvimi</h1>
      <button type="button" class="dugme birincil" data-eylem="ics" ${olaylar.length ? "" : "disabled"} data-cy="ics">Takvimime ekle (.ics)</button></div>
    <p class="soluk">Belge bitişleri ve yıllık hak kontrolleri. Dosyayı telefon, Google veya Outlook takvimine aktarın; her biri 3 gün önce hatırlatır.</p>
    ${
      olaylar.length
        ? `<ol class="takvim">${olaylar
            .map((o) => `<li data-cy="olay"><time>${tarih(o.tarih)}</time><b>${esc(o.baslik)}</b><small>${esc(o.aciklama)}</small></li>`)
            .join("")}</ol>`
        : `<p class="bos">Hatırlatılacak bir şey yok. Hane ve belge ekledikçe burası dolar.</p>`
    }`;
}

// ---------------------------------------------------------------- Formlar (dialog)

function pencereAc(html) {
  const d = $("#pencere");
  d.innerHTML = html;
  d.showModal();
  d.querySelector("input, select")?.focus();
}

function secenekler(sozluk, secili) {
  return Object.entries(sozluk)
    .map(([k, v]) => `<option value="${k}" ${k === secili ? "selected" : ""}>${esc(v)}</option>`)
    .join("");
}

function uyeFormu(u = {}) {
  const ilk = !durum.hane.uyeler.length;
  pencereAc(`
    <form method="dialog" data-form="uye" data-id="${esc(u.id ?? "")}" data-cy="uye-formu">
      <h2 id="pencere-baslik">${u.id ? "Kişiyi düzenle" : "Kişi ekle"}</h2>
      <div class="izgara">
        <label class="genis">Ad soyad<input name="ad" required value="${esc(u.ad)}" data-cy="f-ad"></label>
        <label>Yakınlık<select name="yakinlik" data-cy="f-yakinlik">${secenekler(YAKINLIK, u.yakinlik ?? (ilk ? "kendisi" : "cocuk"))}</select></label>
        <label>Yaş<input name="yas" type="number" min="0" max="120" required value="${esc(u.yas)}" data-cy="f-yas"></label>
        <label class="genis">Sağlık güvencesi<select name="sosyalGuvence" data-cy="f-guvence">${secenekler(GUVENCE, u.sosyalGuvence ?? "yok")}</select></label>
        <label>Aylık net gelir (TL)<input name="aylikGelir" type="number" min="0" step="0.01" required value="${esc(u.aylikGelir ?? "")}" data-cy="f-gelir"></label>
        <label class="onay"><input type="checkbox" name="vatandas" ${u.vatandas === false ? "" : "checked"}> T.C. vatandaşı</label>
        <label class="onay"><input type="checkbox" name="aylikBaglanmis" ${u.aylikBaglanmis ? "checked" : ""}> 2022 veya SGK'dan aylık alıyor</label>
        <label>Öğrenim<select name="ogrenim" data-cy="f-ogrenim">${secenekler(OGRENIM, u.ogrenim ?? "yok")}</select></label>
        <label>Öğretim türü<select name="ogretimTuru"><option value="orgun" ${u.ogretimTuru !== "acik" ? "selected" : ""}>Örgün</option><option value="acik" ${u.ogretimTuru === "acik" ? "selected" : ""}>Açık öğretim</option></select></label>
        <label>Bu ayki devamsızlık (gün)<input name="devamsizlikGun" type="number" min="0" max="31" value="${esc(u.devamsizlikGun ?? 0)}"></label>
        <label>Engel oranı (%)<input name="engelOrani" type="number" min="0" max="100" value="${esc(u.engelOrani ?? 0)}" data-cy="f-engel"></label>
        <label class="onay genis"><input type="checkbox" name="agirEngelli" ${u.agirEngelli ? "checked" : ""}> Raporda "ağır engelli / tam bağımlı" ibaresi var</label>
      </div>
      <menu><button type="button" class="dugme" data-eylem="kapat">Vazgeç</button>
        <button type="submit" class="dugme birincil" data-cy="f-kaydet">Kaydet</button></menu>
    </form>`);
}

function belgeFormu(b = {}) {
  const bugunStr = new Date().toISOString().slice(0, 10);
  const kisiler = `<option value="">Hane (ortak belge)</option>${durum.hane.uyeler
    .map((u) => `<option value="${u.id}" ${u.id === b.kisiId ? "selected" : ""}>${esc(u.ad)}</option>`)
    .join("")}`;
  pencereAc(`
    <form method="dialog" data-form="belge" data-id="${esc(b.id ?? "")}" data-cy="belge-formu">
      <h2 id="pencere-baslik">${b.id ? "Belgeyi düzenle" : "Belge ekle"}</h2>
      <div class="izgara">
        <label class="genis">Belge türü<select name="tur" data-cy="f-tur">${Object.entries(BELGE_TURLERI)
          .map(([k, v]) => `<option value="${k}" ${k === b.tur ? "selected" : ""}>${esc(v.ad)}</option>`)
          .join("")}</select></label>
        <label class="genis">Kime ait<select name="kisiId" data-cy="f-kisi">${kisiler}</select></label>
        <label>Belge tarihi<input name="belgeTarihi" type="date" required max="${bugunStr}" value="${esc(b.belgeTarihi ?? bugunStr)}" data-cy="f-belge-tarihi"></label>
        <label>Bitiş tarihi (varsa)<input name="bitisTarihi" type="date" value="${esc(b.bitisTarihi ?? "")}"></label>
        <label class="genis">e-Devlet barkod no (isteğe bağlı)<input name="barkod" value="${esc(b.barkod ?? "")}" placeholder="ör. NVI-XXXX-XXXX"></label>
        <label class="genis">Dosya (PDF/fotoğraf, isteğe bağlı)<input name="dosya" type="file" accept="application/pdf,image/*"></label>
      </div>
      <menu><button type="button" class="dugme" data-eylem="kapat">Vazgeç</button>
        <button type="submit" class="dugme birincil" data-cy="f-belge-kaydet">Kaydet</button></menu>
    </form>`);
}

// ---------------------------------------------------------------- Başvuru dosyası (yazdırılabilir)

function basvuruDosyasi(anahtar) {
  const s = degerlendir(durum.hane, durum.cuzdan, { bugun: bugun() }).find((x) => x.anahtar === anahtar);
  if (!s) return;
  const h = haneHesabi(durum.hane);
  const basvuran = durum.hane.uyeler.find((u) => u.yakinlik === "kendisi") ?? durum.hane.uyeler[0];
  const icerik = `
    <article class="dosya" data-cy="dosya">
      <header><h1>${esc(s.program.ad)} — başvuru hazırlık dosyası</h1>
        <p>${tarih(bugun())} · Hak Cüzdanı ile hazırlanmıştır, resmi belge değildir.</p></header>
      <h2>Başvuran</h2>
      <p>${esc(basvuran?.ad)} · ${esc(durum.hane.ilce)}${durum.hane.ilce && durum.hane.il ? " / " : ""}${esc(durum.hane.il)}${s.aday ? ` · Hak sahibi: <b>${esc(s.aday.ad)}</b>` : ""}</p>
      <h2>Hane</h2>
      <table><thead><tr><th>Ad</th><th>Yakınlık</th><th>Yaş</th><th>Aylık gelir</th></tr></thead><tbody>
        ${durum.hane.uyeler.map((u) => `<tr><td>${esc(u.ad)}</td><td>${esc(YAKINLIK[u.yakinlik])}</td><td>${esc(u.yas)}</td><td>${tl(Number(u.aylikGelir || 0))}</td></tr>`).join("")}
      </tbody></table>
      <p>Kişi başı aylık gelir: <b>${h.gelirBilinmiyor ? "?" : tl(h.kisiBasiGelir)}</b></p>
      <h2>Şartlar</h2>
      <ul>${s.kosullar.map((k) => `<li>${k.durum === true ? "☑" : k.durum === false ? "☒" : "☐"} ${esc(k.aciklama)}${k.detay ? ` — ${esc(k.detay)}` : ""}</li>`).join("")}</ul>
      <h2>Belge kontrol listesi</h2>
      <ul>
        ${s.belgeler.tamam.map((b) => `<li>☑ ${esc(b.ad)}</li>`).join("")}
        ${[...s.belgeler.eski, ...s.belgeler.eksik].map((b) => `<li>☐ ${esc(b.ad)} — ${esc(BELGE_TURLERI[b.tur].nereden)}</li>`).join("")}
      </ul>
      <h2>Nereye başvurulur</h2><p>${esc(s.program.nereye)} · Dayanak: ${esc(s.program.kaynak)}</p>
      <h2>Dilekçe taslağı</h2>
      <div class="dilekce">
        <p class="sag">${tarih(bugun())}</p>
        <p class="orta"><b data-cy="muhatap">${esc(s.program.muhatap(durum.hane).toLocaleUpperCase("tr-TR"))}</b></p>
        <p>${esc(durum.hane.ilce || "……")} ilçesinde ikamet etmekteyim. ${s.aday && s.aday.id !== basvuran?.id ? `${esc(buyukBasla(YAKINLIK_BENIM[s.aday.yakinlik] ?? "yakınım"))} ${esc(s.aday.ad)} adına ` : ""}${esc(s.program.ad)} kapsamında
          değerlendirilmek istiyorum. ${durum.hane.uyeler.length} kişilik hanemizin aylık toplam geliri ${h.gelirBilinmiyor ? "……" : tl(h.toplamGelir)} olup
          gerekli belgeler ekte sunulmuştur.</p>
        <p>Gereğini saygılarımla arz ederim.</p>
        <p class="sag">${esc(basvuran?.ad)}<br>İmza</p>
        <p>Adres: …………………………………………<br>Telefon: …………………</p>
      </div>
    </article>`;
  $("#yazdir").innerHTML = icerik;
  pencereAc(`<div class="dosya-onizleme">${icerik}</div>
    <menu><button type="button" class="dugme" data-eylem="kapat">Kapat</button>
      <button type="button" class="dugme birincil" data-eylem="yazdir" data-cy="yazdir">Yazdır / PDF kaydet</button></menu>`);
}

// ---------------------------------------------------------------- Olaylar

function indir(ad, metin, tur) {
  const url = URL.createObjectURL(new Blob([metin], { type: tur }));
  const a = Object.assign(document.createElement("a"), { href: url, download: ad });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const eylemler = {
  "ornek-yukle": () => {
    durum = ornekDurum(bugun());
    kaydetVeCiz("Örnek hane yüklendi: Yılmaz ailesi (kurgusal)");
    location.hash = "#haklar";
    window.scrollTo(0, 0);
  },
  "degil-goster": (el) => {
    uygunOlmayanlariGoster = el.checked;
    ciz();
  },
  "uye-ekle": () => uyeFormu(),
  "uye-duzenle": (el) => uyeFormu(durum.hane.uyeler.find((u) => u.id === el.dataset.id)),
  "uye-sil": (el) => {
    const u = durum.hane.uyeler.find((x) => x.id === el.dataset.id);
    if (!confirm(`${u.ad} haneden çıkarılsın mı? Bu kişiye ait belgeler de silinir.`)) return;
    durum.hane.uyeler = durum.hane.uyeler.filter((x) => x.id !== u.id);
    durum.cuzdan.filter((b) => b.kisiId === u.id).forEach((b) => depo.dosyaSil(b.id).catch(() => {}));
    durum.cuzdan = durum.cuzdan.filter((b) => b.kisiId !== u.id);
    kaydetVeCiz(`${u.ad} çıkarıldı`);
  },
  "belge-ekle": (el) => belgeFormu({ tur: el.dataset.tur, kisiId: el.dataset.kisi || null }),
  "belge-duzenle": (el) => belgeFormu(durum.cuzdan.find((b) => b.id === el.dataset.id)),
  "belge-sil": (el) => {
    if (!confirm("Belge cüzdandan silinsin mi?")) return;
    durum.cuzdan = durum.cuzdan.filter((b) => b.id !== el.dataset.id);
    depo.dosyaSil(el.dataset.id).catch(() => {});
    kaydetVeCiz("Belge silindi");
  },
  "dosya-ac": async (el) => {
    const blob = await depo.dosyaGetir(el.dataset.id);
    if (!blob) return bildir("Dosya bu tarayıcıda bulunamadı");
    window.open(URL.createObjectURL(blob), "_blank", "noopener");
  },
  dosya: (el) => basvuruDosyasi(el.dataset.anahtar),
  yazdir: () => window.print(),
  kapat: () => $("#pencere").close(),
  ics: () => {
    const sonuclar = degerlendir(durum.hane, durum.cuzdan, { bugun: bugun() });
    indir("hak-cuzdani-takvim.ics", icsUret(hatirlaticilar(sonuclar, durum.cuzdan, bugun())), "text/calendar");
    bildir("Takvim dosyası indirildi");
  },
  "disa-aktar": () => indir("hak-cuzdani-profil.json", JSON.stringify(durum, null, 2), "application/json"),
  "hepsini-sil": () => {
    if (!confirm("Hane bilgileri ve tüm belgeler bu cihazdan silinsin mi? Bu işlem geri alınamaz.")) return;
    durum = depo.bosDurum();
    depo.dosyalariTemizle().catch(() => {});
    kaydetVeCiz("Tüm veriler silindi");
    location.hash = "#haklar";
  },
};

document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-eylem]");
  if (!el || el.tagName === "INPUT") return;
  eylemler[el.dataset.eylem]?.(el, ev);
});

document.addEventListener("change", async (ev) => {
  const el = ev.target;
  if (el.dataset.eylem === "degil-goster") return eylemler["degil-goster"](el);
  if (el.dataset.eylem === "ice-aktar" && el.files[0]) {
    try {
      durum = depo.dogrula(JSON.parse(await el.files[0].text()));
      kaydetVeCiz("Profil içe aktarıldı");
    } catch (hata) {
      bildir(`İçe aktarılamadı: ${hata.message}`);
    }
    el.value = "";
  }
  const adres = el.closest("[data-form=adres]");
  if (adres) {
    durum.hane[el.name] = el.value.trim();
    kaydetVeCiz();
  }
});

document.addEventListener("submit", async (ev) => {
  const form = ev.target;
  if (form.dataset.form === "adres") return ev.preventDefault();
  if (form.dataset.form === "uye") {
    const v = Object.fromEntries(new FormData(form));
    const kayit = {
      id: form.dataset.id || depo.yeniKimlik(),
      ad: v.ad.trim(),
      yakinlik: v.yakinlik,
      yas: Number(v.yas),
      sosyalGuvence: v.sosyalGuvence,
      aylikGelir: Number(v.aylikGelir),
      vatandas: v.vatandas === "on",
      aylikBaglanmis: v.aylikBaglanmis === "on",
      ogrenim: v.ogrenim,
      ogretimTuru: v.ogretimTuru,
      devamsizlikGun: Number(v.devamsizlikGun || 0),
      engelOrani: Number(v.engelOrani || 0),
      agirEngelli: v.agirEngelli === "on",
    };
    const i = durum.hane.uyeler.findIndex((u) => u.id === kayit.id);
    if (i >= 0) durum.hane.uyeler[i] = kayit;
    else durum.hane.uyeler.push(kayit);
    kaydetVeCiz(`${kayit.ad} kaydedildi`);
  }
  if (form.dataset.form === "belge") {
    const v = new FormData(form);
    const id = form.dataset.id || depo.yeniKimlik();
    const dosya = v.get("dosya");
    const eski = durum.cuzdan.find((b) => b.id === id);
    const kayit = {
      id,
      tur: v.get("tur"),
      kisiId: v.get("kisiId") || null,
      belgeTarihi: v.get("belgeTarihi"),
      bitisTarihi: v.get("bitisTarihi") || null,
      barkod: v.get("barkod").trim() || null,
      dosyaVar: eski?.dosyaVar ?? false,
    };
    if (dosya && dosya.size) {
      try {
        await depo.dosyaKaydet(id, dosya);
        kayit.dosyaVar = true;
      } catch {
        bildir("Dosya kaydedilemedi; belge bilgisi yine de eklendi");
      }
    }
    durum.cuzdan = eski ? durum.cuzdan.map((b) => (b.id === id ? kayit : b)) : [...durum.cuzdan, kayit];
    kaydetVeCiz(`${BELGE_TURLERI[kayit.tur].ad} cüzdana eklendi`);
  }
});

// ---------------------------------------------------------------- Yönlendirme

const GORUNUMLER = { haklar: haklarGorunumu, hane: haneGorunumu, cuzdan: cuzdanGorunumu, takvim: takvimGorunumu };

function ciz() {
  const sekme = location.hash.slice(1) in GORUNUMLER ? location.hash.slice(1) : "haklar";
  $("#ana").innerHTML = GORUNUMLER[sekme]();
  document.querySelectorAll("[data-sekme]").forEach((a) => {
    if (a.dataset.sekme === sekme) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}

window.addEventListener("hashchange", () => {
  ciz();
  window.scrollTo(0, 0);
  $("#ana").focus({ preventScroll: true });
});
$("[data-cy=donem]").textContent = PARAMETRELER_2026.donem;
ciz();
