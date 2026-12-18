# Hak Cüzdanı — belgeni bir kez kanıtla, hakkını kaçırma

**YZM301 · Ödev 3: Yeni Deprem Üretmek** · Mehmet Akif Demirci (241478037)

Türkiye'de bir hanenin hangi sosyal yardım ve desteklere uygun olduğunu **gerekçesiyle** hesaplayan,
belgeleri bir kez toplayıp her başvuruda yeniden kullandıran, eskiyen belgeyi hatırlatan ve başvuru
dosyasını (dilekçe dahil) hazırlayan bir web uygulaması. Bütün veri kullanıcının cihazında kalır.

| | |
|---|---|
| **Canlı uygulama** | **https://mehmtakif.github.io/hak-cuzdani/** (kurulum gerekmez, telefondan da açılır) |
| **Demo videosu (YouTube, 51 sn)** | https://youtu.be/pFXS9dipu8Y |
| Çalıştır | `npm install && npm run serve` → http://localhost:8091 |
| Dene | Açılış ekranında **"Örnek haneyle dene"** (kurgusal Yılmaz ailesi) |
| Test | `npm test` → 60 birim testi + 18 uçtan uca (Cypress) test |

<p>
<img src="docs/ekranlar/2-haklarim.png" width="190" alt="Haklarım ekranı">
<img src="docs/ekranlar/3-gerekce-ve-belgeler.png" width="190" alt="Gerekçe ve belge kontrolü">
<img src="docs/ekranlar/4-basvuru-dosyasi.png" width="190" alt="Başvuru dosyası ve dilekçe">
<img src="docs/ekranlar/6-belge-cuzdani.png" width="190" alt="Belge cüzdanı">
</p>

## 1. Deprem: "Plaid for Government Benefits" (YC, Kış 2027)

Y Combinator'ın [Kış 2027 Requests for Startups](https://www.ycombinator.com/rfs) listesinde
Gustaf Alströmer'in yazdığı **"Plaid for Government Benefits"** fikri şunu söylüyor: Sosyal yardıma
başvuran herkes gelirini, hanesini ve adresini her program için ve her yenilemede baştan kanıtlıyor.
Kurumların her biri ayrı portal kullanıyor ve veri paylaşmıyor. İnsanlar tek bir eksik belge yüzünden
reddediliyor, memurlar bordroları elle kontrol ediyor. Aynı karmaşık sistem hem dürüst başvurana kapıyı
kapatıyor hem de sahteciliğe açık kalıyor. YC bu sorunu tek profil, tek kanıt, çok program şeklinde çözen
bir "Plaid" istiyor (Plaid, ABD'de bankaları tek API'de birleştiren şirket).

Neden "deprem": Yapay zekâ ve dijital kimlik aynı anda olgunlaştı. Bu da devletle vatandaş arasındaki
"kâğıt işi" katmanını yazılımın üstlenebileceği bir noktaya getirdi. Fikir 2026 sonrasına ait, YC'nin en
güncel listesinden.

## 2. Klon değil, Türkiye versiyonu (yerelleştirme ve yenilik)

ABD'deki karşılığı SNAP/Medicaid gibi programlarla çalışır. Hak Cüzdanı aynı fikri Türkiye'nin
mevzuatına, belge düzenine ve gerçek dertlerine uyarlar:

| Türkiye'deki dert | Hak Cüzdanı'nın cevabı |
|---|---|
| Aynı bilgiler SYDV'ye, il müdürlüğüne, KYK'ya ayrı ayrı veriliyor | **Tek hane profili**, 9 program aynı anda değerlendirilir (`src/programlar.js`) |
| "Neden reddedildim?" sorusunun cevabı yok | **Gerekçeli sonuç:** her şart ✓/✗/? ve sayısıyla ("kişi başı 3.000,00 TL / eşik 9.358,50 TL") |
| e-Devlet barkodlu belgeler 30 gün sonra "eski" sayılıyor, gişede geri çevriliyor | **Belge cüzdanı:** tazelik ve bitiş takibi, başvuru öncesi "yenile" uyarısı |
| Yardımlar yenilemede kesiliyor, kimse hatırlatmıyor | **Takvim (.ics):** belge bitişleri ve yıllık hak kontrolleri telefona eklenir, 3 gün önce hatırlatır |
| Dilekçe yazmak, hangi kuruma gidileceğini bilmek zor | **Başvuru dosyası:** hane tablosu, şart listesi, belge kontrol listesi ve kurum adına dilekçe taslağı; yazdır/PDF |
| Hassas veri (gelir, engel oranı) için güven sorunu | **KVKK:** sunucu yok. Profil `localStorage`'da, dosyalar `IndexedDB`'de; uçtan uca testle kanıtlı ("hiçbir istek başka sunucuya gitmez") |
| Kurumların takdir yetkisi var, kesin kural yok | **Dürüst belirsizlik:** "Uygun / Olası (kurum karar verir) / Bilgi eksik / Uygun değil" ayrımı |
| Belediyelerin kendi yardımları dağınık | **B2G şablonu:** bir belediye programını 15 satırlık bildirimsel tanımla ekler (`ornek-belediye`, kurgusal örnek) |

Değerlendirilen programlar: GSS gelir testi · 65 yaş aylığı · engelli aylığı · evde bakım yardımı ·
SYDV periyodik yardım · Şartlı Eğitim Yardımı (ŞEY) · KYK kredisi · KYK bursu · örnek belediye programı.

## 3. Kurulum (3 komut)

```bash
npm install            # Node 20+ (geliştirmede Node 24 kullanıldı)
npm run serve          # http://localhost:8091
npm test               # birim (node --test) + uçtan uca (Cypress, sunucuyu kendisi açar)
```

Diğer komutlar: `npm run test:birim` (yalnızca kural motoru, ~0,1 sn, bağımlılıksız) ·
`npm run cy:open` (Cypress arayüzü) · `npm run ekranlar` (README görsellerini yeniden üretir).
Derleme adımı yoktur: saf HTML + ES modülleri.

## 4. Mimari

```
index.html ── src/arayuz.js  (görünümler, formlar, olaylar; tek sayfa, #hash yönlendirme)
                 │
                 ├── src/motor.js        saf uygunluk motoru: degerlendir(hane, cuzdan) → sonuçlar
                 │      ├── src/programlar.js   9 program, bildirimsel şartlar (kesin / genel ölçüt)
                 │      ├── src/parametreler.js yıla bağlı tutarlar; eşikler asgari ücretten TÜRETİLİR
                 │      └── src/belgeler.js     belge türleri, tazelik/bitiş hesabı (takvim günü bazlı)
                 ├── src/takvim.js       hatırlatıcılar + RFC 5545 .ics üretimi
                 ├── src/depo.js         localStorage (profil) + IndexedDB (dosyalar), içe/dışa aktarma doğrulaması
                 └── src/ornek.js        kurgusal örnek hane (sunum + regresyon testi)
```

Tasarım kararları:

- **Kurallar veri, motor genel.** Bir şart `{ aciklama, kesin, kontrol(ctx) → true | false | null }`
  biçimindedir. `null` "bilgi eksik" demektir; eksik bilgi "uygun değil" sayılmaz, kullanıcıdan istenir.
- **Tutar değil, formül.** Eşikler (`brüt/3`, `net/3`, `net×2/3`) asgari ücretten hesaplanır. 2027 asgari
  ücreti açıklanınca yalnızca `parametreler.js`'deki iki sayı değişir, testler eşikleri yeniden doğrular.
- **Sıralama umut sırasına göre:** uygun → olası → bilgi eksik → uygun değil. Uygun olmayanlar varsayılan
  olarak gizlidir ama tek tıkla gerekçeleriyle görülebilir.

## 5. Test stratejisi

| Katman | Araç | Ne test ediliyor | Sayı |
|---|---|---|---|
| Birim | `node --test` (`tests/`) | Eşik türetme, hane hesabı, **sınır değerler** (11.009,99 ✓ / 11.010,00 ✗; %39/%40; 17/18 yaş; 4/5 gün devamsızlık; 30./31. gün), sonuç birleştirme, belge sahipliği, saat dilimi kayması, ICS biçimi ve kaçışlama, program tanımlarının bütünlüğü, örnek hane regresyonu | 60 |
| Uçtan uca | Cypress 16, 390×844 telefon ekranı (`cypress/e2e/`) | Karşılama → örnek hane; sıfırdan hane kurma; gelir değişince hak kaybı; kalıcılık; **XSS**; karttan eksik belge ekleme (dosya yükleme dahil); eskimiş belgeyi yenileme; başvuru dosyası + yazdırma; .ics indirme; **dışarı giden istek yok**; profil dışa/içe aktarma; bozuk dosya; tüm verileri silme | 18 |

**Testler hatayı gerçekten yakalıyor mu? (elle mutasyon kontrolü):** Koda bilerek iki hata sokuldu ve
testler çalıştırıldı:

1. Eşik karşılaştırmasında `<` yerine `<=` → `tam eşik → uygun değil` testi kırıldı (49/50).
2. Belgenin son gününü "eskimiş" sayan `kalanGun <= 0` → bir belge testi kırıldı (49/50).

Hatalar geri alındıktan sonra testlerin hepsi geçti.

Son koşu: `npm run test:birim` → **60/60**, `npm run test:e2e` → **18/18** (17 Aralık 2026).

## 6. Parametreler ve kaynaklar (2026 Temmuz–Aralık)

| Parametre | Değer | Kaynak |
|---|---|---|
| Asgari ücret (brüt / net) | 33.030,00 / 28.075,50 TL | [ÇSGB duyurusu](https://csgb.gov.tr/haberler/2026-yilinda-gecerli-olacak-yeni-asgari-ucret-28-bin-75-lira-olarak-belirlendi/) · [PwC Sosyal Güvenlik Bülteni 2025/27](https://www.pwc.com.tr/tr/hizmetlerimiz/insan-yonetimi-ve-organizasyon-danismanligi/sosyal-guvenlik-hizmetleri/bultenler/2025/2026-yili-asgari-ucreti-ve-asgari-ucret-destegi-hk.html) |
| GSS gelir testi eşiği / aylık prim | brüt ÷ 3 = 11.010,00 TL / 1.981,80 TL | 5510 SK md. 60/1-g · [karekod.org özeti](https://www.karekod.org/blog/devlet-gss-primini-kimler-icin-oduyor/) |
| 65 yaş aylığı | 7.257,00 TL | 2022 SK · [GZT, Temmuz 2026](https://www.gzt.com/ekonomi/temmuz-memur-zammi-2026-65-yas-ayligi-engelli-maasi-ve-evde-bakim-yardimi-ne-kadar-oldu-ekonomi-haberleri-4237989) · [Habertürk](https://www.haberturk.com/sosyal-yardim-odemeleri-temmuz-zamlari-2026-zamli-evde-bakim-maasi-engelli-maasi-65-yas-ayligi-cocuk-destegi-ne-kadar-oldu-3896994) |
| Engelli aylığı %40–69 / %70+ | 5.793,30 / 8.690,01 TL | aynı kaynaklar |
| 2022 aylıkları gelir şartı | kişi başı < net ÷ 3 = 9.358,50 TL | 2022 SK md. 1 |
| Evde bakım aylığı / gelir şartı | 15.755,00 TL / net × 2/3 = 18.717,00 TL | [GZT, evde bakım Temmuz 2026](https://www.gzt.com/ekonomi/evde-bakim-ayligi-zammi-hesaplama-2026-temmuz-evde-bakim-maasi-ne-kadar-oldu-kac-lira-zamlandi-4237925) |

Tutarların bir kısmı haber sitelerinden derlendi. Kesin tutar için ilgili kurumun duyurusu esas alınmalıdır.

## 7. Sınırlamalar (dürüst liste)

- **Ön kontroldür, karar değildir.** Hiçbir kurumla entegrasyon yok (e-Devlet'in herkese açık bir API'si yok).
  Barkod numarası kullanıcı tarafından girilir.
- **Hane geliri sadeleştirilmiştir:** kurumlar bazı gelirleri (ör. bazı sosyal yardımlar) hane gelirine
  katmayabilir, mal varlığını ayrıca değerlendirir. Uygulama bunu kullanıcıya açıkça yazar.
- Engelli yakını aylığı, doğum yardımı ve belediyelere özel programlar kapsamda değil. Doğum yardımı
  tutarlarını güvenilir bir kaynaktan doğrulayamadığım için eklemedim.
- ŞEY aylık tutarları sınıfa ve cinsiyete göre değiştiği için gösterilmiyor; yalnızca uygunluk hesaplanıyor.
- 2027 asgari ücreti açıklanınca `parametreler.js` güncellenmelidir.

## 8. Ürün kararları — bilerek yapmadığım 3 özellik

| Özellik | Neden yapmadım |
|---|---|
| Sunucu + hesap sistemi | Gelir, engel oranı ve kimlik belgesi en hassas kişisel veriler arasında. "Veri cihazdan çıkmaz" ilkesi hem KVKK riskini sıfırlıyor hem de kullanıcının güvenini kazanmanın en kısa yolu. Cihazlar arası taşıma için JSON dışa/içe aktarma var. |
| LLM ile "durumunu anlat, uygunluğunu söyleyeyim" | Yardım uygunluğu yanlış söylendiğinde bedeli ağır. Kurallar deterministik, test edilebilir ve her sonucun gerekçesi gösterilebilir. LLM ancak profil doldurmaya yardımcı olarak, kural motorunun önünde yer alabilir. |
| Otomatik "başvur" düğmesi | Başvuru kurumda veya e-Devlet'te, kişinin kendi kimliğiyle yapılmalı. Uygulama dosyayı hazırlar, gönderimi kullanıcıya bırakır. |

## 9. Coding agent kullanım beyanı

- **Claude Code (Opus 5.5):**
  - Classroom'daki ödev metnini okudu.
  - YC RFS (Kış 2027) ve Hacker News'i tarayıp 4 aday çıkardı.
  - 2026 tutarlarını web aramasıyla derledi.
  - Kod, testler ve bu README'nin ilk taslağını yazdı.
- **Kararları ben verdim:** 4 aday arasından "Plaid for Government Benefits" fikrini ve Türkiye
  versiyonunu ben seçtim.
- **Ajan çıktısında yakalanıp düzeltilenler:**
  - Takvim hatırlatmaları gece yarısı saat dilimi yüzünden bir gün erken düşüyordu. Tarih hesabı takvim
    günü bazına çevrildi ve testi eklendi.
  - Dilekçe hitabı "(2022 SAYILI KANUN)'NA" diye çıkıyordu. Her programa açık bir muhatap
    ("… Vakfı Başkanlığına") eklendi.
  - Başvuru dosyası tablosu telefonda taşıyordu.
  - Doğrulanamayan e-Devlet derin bağlantıları kaldırıldı.
- **Doğrulama ajanın sözüne değil komut çıktısına dayanıyor:** `npm run test:birim`, `npm run test:e2e`,
  elle mutasyon kontrolü ve tarayıcıda telefon görünümü kontrolü.
