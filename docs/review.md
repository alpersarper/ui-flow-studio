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
