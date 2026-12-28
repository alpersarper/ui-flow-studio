# UI Flow Studio: ürün özeti

Ham kaynak: `notes/idea.md`. Bu dosya 2026-12-28 gece koşusunda operator tarafından yazıldı.

**Kitle:** Tasarımcısı az, kendi component kütüphanesi olan küçük ürün ekibindeki frontend
geliştirici. Aracı toplantıdan önce tek başına kullanabilmeli; ekibi ikna etmesi gerekmemeli.

**Problem:** Feature toplantıda happy path olarak konuşuluyor. Loading, empty, error, timeout,
yetki ve çift tıklama geliştiricinin kafasında kalıyor, geliştirmede "sürpriz" oluyor.

**Vaat:** Üç ekran çizersin; araç gerçekte kaç state'e karar vermen gerektiğini, nedenini ve
hangilerinin boş olduğunu gösterir. Kararlar ajanın uygulayacağı pakete dönüşür.

**Çekirdek ayrım:** Ürün "çizimden UI üretmek" değil, **kapsamı görünür kılmak**. Çizim ve
önizleme bunun aracı.

**Rakipler:** araştırılmadı. Fark iddiası doğrulanmış sayılmamalı.
