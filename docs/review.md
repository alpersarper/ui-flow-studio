# Bağımsız inceleme: UI Flow Studio MVP

İncelenen kod: `mvp` dalı, `92dde96`. Yöntem: kod okuması ve http://localhost:5180 üzerinde Playwright.
Aksi yazmayan her bulgu çalıştırılarak üretildi. Betikler ve ekran görüntüleri `.scratch/review/`
altında (gitignore'da): `core.mjs` (paket metinleri), `truth.mjs`, `data.mjs`, `reload.mjs`,
`inter.mjs`, `held.mjs`.

**Sayım:** P1: 2 · P2: 10 · P3: 11

## P1: teslimi engeller

### P1-1. Sonradan eklenen component, başkası için verilmiş kararı devralıyor; paket boşluğu gizliyor
- **Tekrar:** Boş ekrana DataTable koy. Empty için `Say "No orders yet".` yaz, Offline'ı "Read-only list,
  desk use" gerekçesiyle atla, kalanına standart bas. Sonra ItemList ve Form ekle.
- **Kanıt:** Empty "Custom", Offline "Not needed" kalıyor. Kabul ölçütü: `when DataTable, ItemList receives
  zero items, then: Say "No orders yet"`. "Salt okunur liste" gerekçesi artık veri gönderen formu da
  kapsıyor. Ekranda hiçbir uyarı yok (`shots/inherited.png`).
- **Neden P1:** Ürünün tek vaadi kimsenin karar vermediğini göstermek. Burada tersini söylüyor.
- **Yer:** `src/core/analyze.ts:37-41` (karar yalnızca state türüne bağlı), `src/model/schema.ts:100`.
- **En küçük düzeltme:** `custom` ve `skipped` kararına, verildiği andaki `elementIds` listesini isteğe bağlı
  alan olarak yaz. `analyzeScreen`, listede olmayan bir element görürse `missing` döndürsün ve
  nedeni söylesin; eski metin formda dolu gelsin. `standard` kararları olduğu gibi kalabilir.

### P1-2. İkinci sekme, birincideki işin tamamını sessizce siliyor
- **Tekrar:** Uygulamayı iki sekmede aç. A'da beş ekran ekle ve "Saved in this browser" yazısını bekle.
  B'de yalnızca feature adını değiştir. A'yı yenile.
- **Kanıt:** A'da 8 ekran vardı, yenileyince 3 ekran ve B'nin adı geldi. A son ana kadar "Saved in this
  browser" dedi. Yenileme geçmişi de sildiği için geri dönüş yok.
- **Yer:** `src/store/persistence.ts:27-42`.
- **En küçük düzeltme:** Kayıttan sonra `BroadcastChannel` ile haber ver. Haberi alan sekme kaydetmeyi durdursun
  ve "Changed in another tab. Reload or download this copy." göstersin.

## P2: şimdi düzeltilmeli

### P2-1. Open, onay istemeden mevcut projenin yerine geçiyor ve geri alınamıyor
- **Tekrar:** Bir proje çiz, Open ile başka bir dosya seç.
- **Kanıt:** Dialog çıkmadı, Undo pasif; 400 ms sonra eski proje depoda da eziliyor. New ve Sample soruyor.
- **Yer:** `src/app/TopBar.tsx:33-42`, `src/store/project-store.ts:62`.
- **Düzeltme:** `open` da aynı onaydan geçsin. Daha iyisi: `loadProject` öncekini `past`'e koysun; üçü de geri alınır.

### P2-2. Son düzenlemeden hemen sonra yenileyince kayboluyor; yazılmakta olan metin için "Saved" deniyor
- **Tekrar ve kanıt:** Adı değiştir, Enter, hemen yenile: 8 denemede 8 kayıp. 100 ve 250 ms beklemede de
  4'te 4 kayıp; 390 ms ve sonrasında kayıp yok. `visibilitychange` tetikleniyor ve `put` çağrılıyor, ama yazma
  tamamlanmıyor. Goal alanına yazıp alandan çıkmadan 1,5 sn bekleyip yenileyince metin gidiyor; o sırada durum
  "Saved in this browser". Sekme kapatmada, başka sekme açıkken, kayıp görmedim (tek deneme).
- **Yer:** `src/store/persistence.ts:43-49` (yorumdaki söz yenilemede tutmuyor), `src/ui/CommitField.tsx:15-16`.
- **Düzeltme:** Kayıt beklerken ya da alanda işlenmemiş metin varken `beforeunload` ile uyar.

### P2-3. Okunamayan kayıtlı proje yerine habersizce örnek proje açılıyor
- **Tekrar:** IndexedDB'deki projeyi şemaya uymayan bir değerle değiştir (`schemaVersion: 2`), yenile.
- **Kanıt:** "Refund an invoice" açılıyor, durum "Saved in this browser", uyarı yok. Eski veri `:unreadable`
  anahtarında duruyor ama arayüzden ulaşılamıyor. Şema değiştiği gün kullanıcı işini silinmiş sanır.
- **Yer:** `src/store/persistence.ts:16-20`.
- **Düzeltme:** Kalıcı bir uyarı ve okunamayan kopyayı indirme düğmesi.

### P2-4. İzinli bir buton eklemek "veriyi sunucu reddederse" sorusunu yok ediyor; oynatıcı reddedilen veriyi gösteriyor
- **Tekrar:** DataTable ve DangerButton koy. Play'de yüklemeyi "No access" yap.
- **Kanıt:** Neden metni yalnızca "Not everyone may use Delete." Tablo nedenlerden düşüyor. Oynatıcı "No access"
  derken tablo dolu, yalnızca buton gizli (`shots/forbidden-load.png`). Örnek projedeki Invoice detail de böyle:
  faturayı okuma yetkisi olmayan kullanıcıyı kimse sormuyor, state kararlı görünüyor.
- **Yer:** `src/core/analyze.ts:66-67` (`else if`), `src/preview/view.ts:30-32`.
- **Düzeltme:** İki nedeni ve element listesini birleştir. Yükleme reddedildiğinde veri component'leri `no-access` çizilsin.

### P2-5. Paketteki süreler birbiriyle çelişebiliyor
Hepsi `core.mjs` çıktısında:
- **Timeout 2 s, slow 3 s, 0 retry:** kabul listesi "3 s sonra Slow göster" diyor, zaman çizelgesi 2 s'de Timeout'a
  geçiyor. Geçmesi imkânsız bir onay kutusu.
- **Loading 5 s, slow 3 s:** kabul 5 s'de iskelet istiyor, zaman çizelgesinde Loading hiç yok.
- **Slow 9,5 s, timeout 10 s:** ilk tablo "10 s: Filled", ikincisi "10 s: Timeout". Gerçek değer 9999 ms; `formatMs` yuvarlıyor.
- **Özel metin "After 8 s...":** kabul satırı "after 3 s, then: After 8 s", zaman çizelgesi 3 s.
- **Loading atlanmış:** zaman çizelgesi yine "Loading UI appears" diyor.
- **Yer:** `src/core/packet.ts:135-143`, `:163`, `:200-238`; `src/core/standard.ts:23`; `src/core/timeline.ts:42-43`.
- **Düzeltme:** `timeoutMs > slowAfterMs > loadingDelayMs` sağlanmıyorsa Timing panelinde uyar ve pakette açık karar
  olarak yaz. Örnek gecikmeyi iki eşiğin ortasından seç. Özel kararda "When" kısmına standart süreyi yazma; atlanan
  state'in notunu "skipped, nothing shown" yap.

### P2-6. "Hepsi kararlı" yazarken açık kararlar var; koşulsuz ok hem açık karar hem kabul ölçütü
- **Tekrar:** Bütün state'leri kararlı, hedefi ve ekran amacı boş, okunun koşulu yazılmamış bir proje.
- **Kanıt:** Üst çubuk yeşil "All 9 states decided", README "Every derived state has a decision."; `spec.md` ise dört
  açık karar listeliyor (`shots/green-open.png`). Koşulsuz ok `spec.md`'de "davranışı belirsiz say" listesinde,
  `acceptance.md`'de geçmesi gereken onay kutusu.
- **Yer:** `src/core/packet.ts:58`, `:241-248`, `:276-278`; `src/packet/index.tsx:85`.
- **Düzeltme:** `gaps()` sayısını README'ye ve Packet uyarısına ekle. Component'ten çıkan koşulsuz ok ya boşluk
  sayılmasın ya da kabulde BLOCKED olsun; tek kural seç.

### P2-7. State panelindeyken Backspace, seçili component'i sessizce siliyor
- **Tekrar:** Invoices'ta tabloyu seç, States sekmesine dön, Loading için Change'e bas, Backspace'e bas.
- **Kanıt:** 4 elementten 3'e, 5 oktan 4'e. Panel "All 1 states decided" oluyor; silindi mesajı yok. Tıklanan düğme
  kaybolduğu için odak `body`'ye düşüyor. Undo elementi ve oku geri getiriyor.
- **Yer:** `src/editor/Canvas.tsx:194-219`.
- **Düzeltme:** Silmeyi yalnızca odak tuvaldeyken çalıştır ve tahtadaki "Deleted … Undo" mesajını editörde de göster.

### P2-8. Yarım yazılmış karar uyarısız kayboluyor
- **Tekrar:** "Write our own" ile metin yaz, Back to board'a bas ya da Escape'e bas.
- **Kanıt:** Back to board sonrası metin yok, state kararsız, uyarı yok. Escape formu kapatıyor; yeniden açınca metin
  sıfırlanıyor (sıfırlama koddan). Diğer alanlar kapanışta kaydediyor, yani davranış tutarsız.
- **Yer:** `src/editor/StatesPanel.tsx:81-102`.
- **Düzeltme:** Taslağı ekran ve state anahtarıyla modül düzeyinde tut; Escape'te silme.

### P2-9. `traits` alanı olmayan katalog kapsamı sessizce küçültüyor
- **Tekrar:** Export edilen katalogdan `traits` alanlarını sil, Import et.
- **Kanıt:** Hata yok. "12 of 28 undecided" "7 of 11" oluyor, Invoice detail "All 2 states decided". Kendi kataloğunu
  elle yazan ekip için en olası hata bu ve sonucu yanlış yeşil.
- **Yer:** `src/model/schema.ts:20`.
- **Düzeltme:** `traits` içe aktarımda zorunlu olsun (boş dizi geçerli). Import sonrası state sayısı farkını yaz.

### P2-10. Her karardan sonra klavye odağı kayboluyor
- **Tekrar:** Yalnızca klavyeyle "Use standard for Loading" düğmesine bas.
- **Kanıt:** `document.activeElement` `BODY` oluyor. Editör açılınca ve form Escape ile kapanınca da öyle.
- **Yer:** `src/editor/StatesPanel.tsx:92-97`.
- **Düzeltme:** `decide` sonrası odağı kartın başlık düğmesine ver; editör açılışında Back to board'a.

## P3: sonra

1. **İyimser güncellemede Submitting oynatılmıyor.** Karar verilmemişken bile çalıştırmada "Submit succeeded" görünüyor;
   boşluk yalnızca listede. `src/core/timeline.ts:63-64`.
2. **İlk yüklemede offline, dolu tablo gösteriyor.** Not "no request is sent" diyor (`shots/offline-load.png`). "Hiç veri
   yokken çevrimdışı" durumu sorulmuyor. `src/preview/view.ts:37`, `src/core/timeline.ts:27`.
3. **"Decide now" o state'e değil Filled'a götürüyor.** `src/player/Verdict.tsx:21`; `openEditor(screen.id, requirement.kind)` yeter.
4. **Radio ya da checkbox odaktayken Cmd+Z çalışmıyor.** Intent değiştirip hemen geri almak mümkün değil.
   `src/app/TopBar.tsx:23`, `src/editor/typing.ts:3`: yalnızca metin alanlarını say.
5. **Adı silip Enter'a basmak boş bir undo adımı yaratıyor, alan boş kalıyor.** Depoda eski ad duruyor.
   `src/app/TopBar.tsx:58`, `src/editor/index.tsx:81`, `src/ui/CommitField.tsx:11-14`.
6. **Yinelenen element, ok ya da component id'si kabul ediliyor.** React anahtar hatası veriyor. `src/model/schema.ts:127`.
7. **Çok uzun ekran görüntüsü kullanışsız.** 1000×30000 px görüntü 1280×38400 ekran oluyor ve tahtayı kaplıyor; 7200 px
   yükseklikte tuval 127 px genişliğe iniyor. `src/editor/image.ts:15,27`: yüksekliğe de sınır ya da kaydırma.
8. **README "everything needed" diyor, ekran görüntüsü ve kalem çizimi pakette yok.** `spec.md` bunu dürüstçe söylüyor ama
   ajan mevcut ekranı göremiyor. `src/core/packet.ts:92-93`, `:268`: görüntüyü zip'e ekle.
9. **CLAUDE.md ihlalleri.** Kırmızı, kayıt hatası ve bozuk dosya için kullanılıyor (`src/app/TopBar.tsx:74,88`); kural yalnızca
   "kimse karar vermedi" diyor. `window.confirm` (`src/app/TopBar.tsx:48`) native dialog yasağının ruhuna aykırı.
10. **New, ekibin kataloğunu ve zaman standardını da sıfırlıyor.** Timeout 7 s'den 10 s'ye, katalog Starter kit'e döndü.
    `src/store/project-store.ts:7-10`: ikisini yeni projeye taşı.
11. **Eksik state'ler (görüşüm).** Tekil kayıtta "bulunamadı / silinmiş", formda "kaydetmeden çıkış", oturum süresi dolması.
    "Bunu unuturduk" etkisi en çok bunlardan gelir; `Slow` ve `Long content` ise neredeyse her ekranda aynı cevabı alıyor.

## Denedim, dayandı

- Kararsız sayısı üst çubukta, tahtada, `states.md` ve `acceptance.md`'de aynı: örnekte 12.
- Standart sürelerde zaman çizelgesi, metin ve kabul aynı sayıları veriyor; sapma yalnızca kendi ekranını etkiliyor. 0 ms ve 0 retry çökertmiyor.
- Bozuk JSON, dizi ve `null` reddediliyor, mevcut proje kalıyor. BOM'lu dosya açılıyor.
- Aşırı boyut ve konum, boş ad, SVG içinde script, kendine giden ok uygulamayı çökertmedi; script çalışmadı.
- Depo dolunca "Not saved. Download the project to keep it." çıkıyor. Bozuk görüntü anlaşılır hata veriyor.
- Kullanılan component'i içermeyen katalog reddediliyor.
- Ekran ya da ok kaynağı olan element silinince oklar da gidiyor, tek undo hepsini getiriyor.
- Sürükleme, ok tuşuyla kaydırma ve metin girişi birer undo adımı. Metin yazarken V/N/P ve Backspace tuvale sızmıyor.
- 1200 px'te yatay taşma yok. 18 ekran ve uzun adlar okunuyor, editör yaklaşık 50 ms'de açılıyor; yalnızca state sayısı kırpılıyor.
- Tip denetimi temiz, 60 birim testi ve 21 e2e testi geçti (e2e dev sunucusuna karşı; production build'i çalıştırmadım).

## Karar

**MVP çekirdek değeri gösteriyor.** Bir tablo koyunca dokuz state'in nedeniyle çıkması ve oynatıcının "Nobody has decided
what happens here" demesi fikri anlatıyor. Paket, tek seferde çizilip kararlaştırılan bir projede uygulanabilir düzeyde.

**En zayıf nokta: "kararlı" sözüne güvenilemiyor.** Çizim karardan sonra değişince (P1-1), katalog eksik olunca (P2-9) ya da
izinli bir buton eklenince (P2-4) araç yanlışlıkla yeşil gösteriyor. Bu üründe yanlış yeşil, eksik özellikten daha zararlı.

**Kanıtlanmamış olan:** Listenin geliştiriciye yeni bir şey söyleyip söylemediği. "Use standard for all" düğmesi, okumadan
geçmeyi en kolay yol yapıyor; `docs/features/mvp.md` bunu zaten yanılma işareti sayıyor. Geçmiş bir feature'la yapılacak
15 dakikalık sınama, yeni özellikten önce gelmeli.

## İkinci tur

İncelenen kod: `9020c09`. Bütün P1 ve P2 tekrarlarını ve P3 1-10'u yeniden koştum (`r2a.mjs`, `r2b.mjs`, `r2c.mjs`, `r2d.mjs`).
Tip denetimi temiz; 69 birim testi ve dev sunucusuna karşı 36 e2e testi geçti. Production build'i yine çalıştırmadım.

**Açık kalan:** P1: 0 · P2: 3 (P2-5'in bir parçası, Y2-1, Y2-2) · yeni P3: 7

### Bulguların durumu

| Bulgu | Durum | Kanıt |
| --- | --- | --- |
| P1-1 Devralınan karar | Kapandı, yeni verilen kararlar için | ItemList eklenince Empty ve Offline "Undecided", kabulde BLOCKED. Eski kararlar için Y2-1 |
| P1-2 İki sekme | Kapandı | A 8 ekranla kaydetti, B "Not saving" oldu. B'nin düzenlemesi depoya gitmedi; Reload sonrası 8 ekran geldi ve B yine kaydetti |
| P2-1 Open | Kapandı | "Undo, back to the previous project" çıkıyor; editör açıkken üç undo ile eski proje döndü ve kaydedildi |
| P2-2 Yenilemede kayıp | Kapandı | Hemen yenilemede 8/8 korundu; yazılmakta olan Goal metni uyarıyla birlikte kaydedildi |
| P2-3 Okunamayan proje | Kapandı | Uyarı, Download it ve Discard it var. Köşe durum: Y2-3 |
| P2-4 Reddedilen veri | Kapandı | Neden iki parçayı da söylüyor, tablo "You do not have access" gösteriyor |
| P2-5 Süre çelişkileri | **Kısmen açık** | Aşağıda |
| P2-6 "Hepsi kararlı" | Kapandı | README ve Packet uyarısı "4 other points" diyor; component'ten çıkan koşulsuz ok artık yalnızca ölçüt. Üst çubuk hâlâ yeşil, ama yalnızca state'leri sayıyor |
| P2-7 Backspace | Kapandı | Panel düğmesinden sonra 4 element 4 kaldı. Tuvalde silince "Deleted … Undo" çıkıyor |
| P2-8 Yarım karar | Kapandı | Escape ve Back to board sonrası metin duruyor, "Unsaved draft" görünüyor. Yenileme için Y2-2 |
| P2-9 `traits` eksik | Kapandı | Dosya anlaşılır hatayla reddediliyor; boş `traits` ile "30 states before, 12 now" ve Undo import |
| P2-10 Odak | Kapandı | Karardan sonra odak sıradaki kararsız state'te, toplu karardan sonra sayaçta |
| P3-1 İyimser güncelleme | Kapandı | Oynatmada "Submitting undecided" görünüyor |
| P3-2 İlk yüklemede offline | Oynatıcıda kapandı | "Nothing to show offline". Paketin standart metni ilk yükleme için hâlâ bir şey demiyor |
| P3-3 Decide now | Kapandı | Timeout kartına odaklanıyor |
| P3-4 Radio'da Cmd+Z | Kapandı | Geri alıyor |
| P3-5 Boş ad | Kapandı | Undo adımı yok, eski ad geri geliyor |
| P3-6 Yinelenen id | Kapandı | Element id'sinde "Two items share the same id" hatasını gördüm; ok ve component denetimi koddan |
| P3-7 Uzun görüntü | Kapandı | Oranı 4'ü aşan reddediliyor. 390×2000 telefon görüntüsü de reddediliyor; mobil ekipler için sınır dar |
| P3-8 Görüntü pakette yok | Kapandı | Zip'te `screens/` var, dosya imzaları doğru. Kalem çizimleri hâlâ yok ve `spec.md` bunu söylüyor |
| P3-9 CLAUDE.md ihlalleri | Kapandı | Kayıt ve dosya hatalarında kırmızı yok, `window.confirm` kalkmış |
| P3-10 New standardı siliyor | Kapandı | 7 s timeout korundu |

### Hâlâ açık: P2-5, imkânsız ölçüt onay kutusu olarak duruyor
- **Tekrar:** Timeout 2 s, slow 3 s, 0 retry; bütün state'ler standart.
- **Kanıt:** `spec.md` artık "can never appear" diye açık karar yazıyor. `acceptance.md` ise aynı Slow için `[ ]` satırını
  koruyor ve başında "Every checkbox must pass" diyor. Loading 5 s, slow 3 s için de aynısı Loading satırında oluyor.
  Yuvarlama, özel metin ve atlanan state çelişkileri kapandı.
- **Yer:** `src/core/packet.ts:249` (`acceptanceScreen`), `:59`.
- **En küçük düzeltme:** `standardProblems` hangi state'i etkilediğini de döndürsün; o satır BLOCKED'a gitsin.

### Yeni bulgular

#### Y2-1 (P2). Bu değişiklikten önce verilmiş kararlar hiç yeniden açılmıyor
- **Tekrar:** `decidedFor` alanı olmayan özel Empty ve atlanmış Offline kararı içeren bir proje dosyası aç, ItemList ekle.
- **Kanıt:** "All 10 states decided". Yani P1-1, eski kayıtlarda ve eski dosyalarda aynen sürüyor.
- **Yer:** `src/core/analyze.ts:43`: alan yoksa karar her şeyi kapsıyor sayılıyor.
- **En küçük düzeltme:** Proje açılırken alanı olmayan `custom` ve `skipped` kararlara o anki `elementIds` yazılsın;
  örnek projede yapılanın aynısı (`src/sample/index.ts:106-110`).

#### Y2-2 (P2). Yarım yazılmış karar sayfa yenilenince uyarısız kayboluyor
- **Tekrar:** "Write our own" ile metin yaz, kaydetmeden sayfayı yenile.
- **Kanıt:** Uyarı çıkmadı, taslak yok. Diğer metin alanları artık korunuyor; en çok düşünülen metin korunmuyor.
- **Yer:** `src/editor/drafts.ts:7` (yalnızca bellekte), `src/store/persistence.ts:69-77`.
- **En küçük düzeltme:** Taslakları `sessionStorage`'da tut.

#### Y2-3 (P3). İkinci okunamayan proje birincinin üzerine yazılıyor
Uyarı "It is kept, not deleted" diyor; ikinci bozuk kayıttan sonra yalnızca ikincisi inebiliyor. `src/store/persistence.ts:30`.
Düzeltme: anahtara zaman ekle ya da uyarı duruyorken üzerine yazma.

#### Y2-4 (P3). Bozuk ya da büyük SVG içeren proje dosyası Packet görünümünü tamamen boşaltıyor
`data:image/svg+xml,<svg width="100%"/>` "URI malformed", base64 olmayan yaklaşık 240 KB SVG "Maximum call stack size exceeded"
veriyor ve sayfa bomboş kalıyor. Uygulamadan yüklenen görüntüler yeniden kodlandığı için etkilenmiyor. Ekran id'si `../../x`
olan dosya da pakete `screens/../../x.png` yolunu yazıyor. `src/core/packet.ts` içindeki `screenshotPath`, `toBase64` ve
`screenshotFile`. Düzeltme: çözülemeyen görüntüyü atla ve açık nokta olarak yaz, base64'ü parça parça üret, dosya adını temizle.

#### Y2-5 (P3). Kaydedilemeyen değişiklikle ayrılırken uyarı yok
"Not saved" ve "Not saving" durumlarında düzenleyip yenileyince dialog çıkmıyor, değişiklik gidiyor. Ekranda uyarı durduğu için
P3. `src/store/persistence.ts:71`: `failed` ve düzenleme yapılmış `conflict` durumunda da `preventDefault`.

#### Y2-6 (P3). Eski katalogda "Not found" hiç çıkmıyor ve New bunu taşıyor
Önceki sürümde kaydedilen projenin DetailCard'ında `record` yok; New kataloğu koruduğu için sonraki projelere de geçiyor.
`src/model/catalog.ts:17`, `src/store/project-store.ts:8-11`. Düzeltme: README'ye not düş ya da "Starter kit" kataloğunu açılışta yenile.

#### Y2-7 (P3). Taslaklar proje id'sine bağlı, örnek projenin id'si sabit
Sample yeniden açılınca eski taslak "Unsaved draft" olarak görünüyor. Farklı id'li projeye sızmıyor. `src/editor/StatesPanel.tsx:112`.

#### Y2-8 (P3). Slow, timeout'un 1 ms altındaysa "the data arrives" tablosu Timeout ile bitiyor
Slow 9999 ms, timeout 10000 ms: başlık "arrives after 10 s", son satır "10 s: Timeout". `src/core/packet.ts` içindeki `const slow`.
Düzeltme: `Math.round` yerine `Math.floor`.

#### Y2-9 (P3). Paketi uygulayacak ajan içeriği tahmin etmek zorunda
Örnek paketi yeniden okudum; kapsam ve state'ler net, 14 kararsız state üç yerde de aynı. Eksik kalanlar:
- Refund form'un alanları, Payments satırının içeriği ve doğrulama kuralları yok; `fields` ve `items` zorunlu prop. Bu eksik
  "Open decisions"da da geçmiyor, README ise "everything needed" diyor.
- `components.md` DangerButton için "Irreversible action" ve zorunlu `onConfirm` yazıyor; bu ekranda yalnızca form açıyor.
  Değiştirilen davranış yalnızca `flow.json`'daki `traits` alanında ve notta görünüyor.
- Slow ve Timeout kararsızken zaman çizelgesi "Slow message appears" ve "Gave up after 2 attempts" diye anlatıyor.

En küçük düzeltme: `new` ve `change` veri/form component'inin notu boşsa "içeriği yazılmamış" açık noktası ekle.

### Düzeltmelerde aradım, sorun bulmadım

- `decidedFor`: çoğaltma kararı yeniden açıyor, kopyayı silmek ve undo eski karara döndürüyor. Intent'i Removed yapıp geri almak
  kararı bozmuyor. Başka elemente trait eklemek yeniden açıyor. "Still applies" yeni elementi de kapsıyor. Toplu standart düğmesi
  yazılmış karara dokunmuyor.
- `standard` kararı yeni component'te açılmıyor; bu bilinçli (karar 11) ve makul.
- Bekleyen kayıt yokken yenileme uyarı çıkarmıyor.
- İki sekme aynı anda kaydedince ikisi de "Not saving" oluyor. Depoda biri kalıyor, diğeri indirilebiliyor; sessiz kayıp yok.
- Editör açıkken proje değişimini geri almak yanlış projeye yazmıyor. Redo editörü kendiliğinden yeniden açıyor; zararsız.

### Karar

Teslimi engelleyen bir şey kalmadı. "Kararlı" sözü yeni projelerde artık güvenilir; Y2-1 kapanınca eski projelerde de öyle olur.
En zayıf nokta artık doğruluk değil, kanıt: listenin gerçek bir feature'da yeni bir şey söylediği hâlâ sınanmadı.

### Operator notu (ikinci turdan sonra)
Kapatıldı: P2-5'in kalanı, Y2-1, Y2-2, Y2-3, Y2-4, Y2-5, Y2-7, Y2-8 ve Y2-9'un ilk iki maddesi. Bu son düzeltmeleri inceleyici
yeniden sınamadı. P2-5, Y2-1, Y2-2 ve Y2-4 için regresyon testi var; diğerleri yalnızca mevcut testlerle koşuldu.
Açık bırakıldı: Y2-6 (yayımlanmış eski sürüm yok), zaman çizelgesi notlarının kararsız state'i kesin dille anlatması, uzun telefon
görüntülerinin reddi.

## Üçüncü tur

İncelenen kod: `f68f435`. Tip denetimi temiz, 71 birim ve 38 e2e testi (dev sunucusu) geçti, production build'i derlendi.
**Açık kalan:** P1: 0 · P2: 2 (Y3-1, Y3-2; ikisini de düzeltmeler getirdi) · yeni P3: 4. Betikler: `r3a.mjs`-`r3d.mjs`.

| Bulgu | Durum | Kanıt |
| --- | --- | --- |
| P2-5 kalanı | Kapandı | İmkânsız standart Slow ve Loading artık `[ ]` değil BLOCKED. Özel metinli Slow onay kutusu kalıyor, ama `spec.md` çelişkiyi yazıyor |
| Y2-1 Eski kararlar | Kapandı | Dosyadan ve depodan açılan eski projede ItemList eklenince Empty ve Offline yeniden açıldı. Köşe durum: açılışta gerekmeyen state'in eski kararı bağlanmıyor |
| Y2-2 Taslak ve yenileme | Kapandı | İlk açılıştaki örnekte bile taslak ve metni geri geldi; kaydedince temizlendi |
| Y2-3 İkinci okunamayan proje | Kapandı | İndirilen dosyada ikisi de var. Eski biçim için Y3-3 |
| Y2-4 Bozuk ya da büyük SVG | Kapandı | Bozuk SVG açık nokta oluyor, 240 KB SVG zip'e giriyor, `../../x` yolu temizleniyor |
| Y2-5 Kaydedilmeden ayrılma | Kapandı | `failed` ve düzenlenmiş `conflict` uyarıyor; kayıtlıyken, düzenlemesiz çakışmada ve Reload düğmesinde uyarı yok |
| Y2-7 Örnekte eski taslak | Kapandı | Sample yeniden açılınca taslak görünmüyor |
| Y2-8 Slow = timeout − 1 ms | Kapandı | Tablo 9,999 s'de Filled ile bitiyor |
| Y2-9 İçerik tahmini | Kapandı | Notu boş yeni veri/form component'i açık nokta; örnekte alanlar yazılı; trait farkı `components.md`'de; çizelge notları nötr |
| Uzun telefon görüntüsü | Editörde ve board'da çalışıyor | 390×4680 kabul, 4690 ret. Kaydırılmış tuvalde yerleştirme, sürükleme ve ok tuşu doğru; kesilen kartta oklar altta. Play için Y3-1 |

#### Y3-1 (P2). Uzun ekran Play'de okunmuyor
- **Tekrar:** 390×4200 ekranı Play'de aç. **Kanıt:** Sahne yaklaşık 40-50 px genişliğinde, kaydırma yok; hiçbir state okunmuyor.
- **Yer:** `src/player/Stage.tsx:28` hâlâ yüksekliğe sığdırıyor. **Düzeltme:** Tuvaldeki gibi dikey ekranı genişliğe sığdır ve kaydır.

#### Y3-2 (P2). Sample ve eski dosya açılınca "Undo, back to the previous project" çıkmıyor
- **Tekrar:** New, adı "My work" yap, Sample'a bas. **Kanıt:** Bildirim 0; New ve güncel dosyada 1. Üst çubuktaki Undo işi geri getiriyor.
- **Yer:** `src/store/project-store.ts:65`: `bindDecisions` yeni nesne üretiyor, `src/app/TopBar.tsx:26` eskisiyle karşılaştırıyor.
- **Düzeltme:** `replaceWith` içinde yüklemeden sonra store'daki projeyi sakla. P2-1'in düzeltmesi bu yolda geri gitmiş.

#### Y3-3 (P3). Önceki commit'in sakladığı okunamayan proje görünmüyor, yenisi kaybolabiliyor
`9020c09` tek nesne saklıyordu, kod dizi bekliyor (`src/store/persistence.ts:39-40`): uyarı çıkmıyor. Üstüne yeni bir okunamayan kayıt
gelirse açılış "Not saved" oluyor ve ilk düzenleme o kaydı eziyor. Yalnızca geliştirme sürümünü kullananlar etkilenir. Düzeltme: `[kept].flat()`.

#### Y3-4 (P3). Büyük telefonların görüntüsü masaüstü sayılıyor
1290×2796 ve 1440×3120, 1280 genişlikte ekran oluyor; 1170×2532 doğru (390). `src/editor/image.ts:7`. Düzeltme: sınırı 1440'ın üstüne çıkar.

#### Y3-5 (P3). Kaydırılmış tuvalde Offline önizlemesi değişmemiş görünüyor
Bant ekranın en üstünde, görünür alanın dışında kalıyor (`src/editor/Canvas.tsx`). Düzeltme: önizleme başlayınca bandı görünür kıl.

#### Y3-6 (P3). Uzun görüntüyü yatayla değiştirince alttaki element ekranın dışında kalıyor
390×3000 ekranda y=2400'deki liste, 1280×800 görüntüden sonra 244 px'lik ekranın altında ve state üretmeye devam ediyor.
`src/editor/index.tsx:69`. Düzeltme: yüksekliği en alttaki elementin altına kadar tut.

### Operator notu (üçüncü turdan sonra)
Y3-1 - Y3-6'nın hepsi düzeltildi; inceleyici bu son altısını yeniden sınamadı. Y3-1 ve Y3-4'e 1290×2796 görüntüyle tarayıcıda
baktım, Y3-2 için e2e testi var. Y3-3, Y3-5 ve Y3-6 yalnızca mevcut testlerle koşuldu.
