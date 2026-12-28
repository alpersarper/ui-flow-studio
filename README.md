# UI Flow Studio

Bir feature'ın happy path dışındaki kapsamını kod yazılmadan görünür kılar. Ekranları çiz, oklarla
bağla; araç gereken state'leri nedeniyle çıkarır, karar verilmeyeni kırmızı gösterir, akışı gecikme
ve hatalarla oynatır, sonucu bir geliştiricinin ya da ajanın uygulayacağı pakete çevirir.

## Çalıştır

```bash
npm install && npm run dev
```

http://localhost:5180 açılır. İlk açılışta örnek proje gelir: "Refund an invoice".

## İki dakikalık tur

1. **Board:** üç ekran, altlarında state'ler. Kırmızı ve kesik çizgili olana kimse karar vermemiş.
2. **Refund form → Edit:** sağda her state'in nedeni ve üç seçenek (standart, kendi kuralımız, gerekmiyor).
   Soldan bir component yerleştir; yeni state'ler hemen çıkar.
3. **Play:** tablodan bir satıra tıkla, "Never answers" seç. Zaman çizelgesi kararsız state'e girince söyler.
4. **Packet:** `spec.md`, `states.md`, `flow.json`, `components.md`, `acceptance.md`; zip olarak iner.

## Kendi component'lerin

Editörde sol altta **Export** ile katalog şablonunu indir, düzenle, **Import** ile yükle. State'ler
component adından değil `traits` alanından çıkar (`loads-data`, `mutates`, `destructive`...).
Önizleme genel component'lerle çizilir; gerçek kütüphanenin kodu yüklenmez.

## Veri

Sunucu yok. Proje bu tarayıcının IndexedDB'sinde durur; yedek ve paylaşım için **Download** / **Open**.

## Doğrula

```bash
npm run verify   # tip denetimi, birim testler, build, Playwright (kurulu Google Chrome gerekir)
```

## Dokümanlar

`docs/product-brief.md`, `docs/mvp-plan.md`, `docs/decisions.md`, `docs/features/mvp.md`,
`docs/review.md`, `docs/trial.md` (ilk kullanıcı denemesi), `docs/competitors.md`, `docs/try-it.md` (15 dakikalık deneme).
