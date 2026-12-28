# UI Flow Studio: ürün özeti

> **Uyarı, 2026-12-29:** İlk kullanıcı denemesinde (bir ajan, `docs/trial.md`) state listesi deneyimli bir
> frontend geliştiriciye bildiğinin ötesinde kayda değer bir şey söylemedi. Aşağıdaki vaat bu yüzden kanıtlanmış değil.
> Gerçek sınama: `docs/try-it.md`.

Ham kaynak: `notes/idea.md`. Bu dosya 2026-12-28 gece koşusunda operator tarafından yazıldı.

**Kitle:** Tasarımcısı az, kendi component kütüphanesi olan küçük ürün ekibindeki frontend
geliştirici. Aracı toplantıdan önce tek başına kullanabilmeli; ekibi ikna etmesi gerekmemeli.

**Problem:** Feature toplantıda happy path olarak konuşuluyor. Loading, empty, error, timeout,
yetki ve çift tıklama geliştiricinin kafasında kalıyor, geliştirmede "sürpriz" oluyor.

**Vaat:** Üç ekran çizersin; araç gerçekte kaç state'e karar vermen gerektiğini, nedenini ve
hangilerinin boş olduğunu gösterir. Kararlar ajanın uygulayacağı pakete dönüşür.

**Çekirdek ayrım:** Ürün "çizimden UI üretmek" değil, **kapsamı görünür kılmak**. Çizim ve
önizleme bunun aracı.

**Rakipler** (`docs/competitors.md`, 2026-12-29; satıcı beyanlarına dayanır, ürünler denenmedi): "Her
ekranın state'leri + ajana paket" tek başına fark değil; Figr ve Mowgli bunu sattığını söylüyor. Bulunamayan, yani
savunulabilecek kısım: kararsız olanın kuralla ve nedeniyle çıkarılması, karar verilene kadar kırmızı kalması ve sebebi
değişince yeniden açılması. Başlık bu olmalı, "state'leri gösteriyoruz" değil.
