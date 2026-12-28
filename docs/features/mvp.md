# Özellik notu: MVP

> Alper yokken operator doldurdu, onay bekliyor.

## 1. Problem
- **Kim, hangi anda takılıyor?** Tasarımcısız ekipteki frontend geliştirici, feature toplantısında
  yalnızca happy path konuşulurken.
- **Bugün ne yapıyor?** Ekran görüntüsünün üstüne Miro/Excalidraw'da çiziyor; state'leri aklında tutuyor.
- **Nereden biliyoruz?** Alper'in kendi deneyimi (`notes/idea.md`, Köken). Başka ekipler: varsayım.
- **Başarı neye benzer?** Üç ekranlık bir akışta, kod yazılmadan, kararsız state sayısı görünür
  ve sıfıra indirilebilir.
- **Kapsam dışı:** `docs/mvp-plan.md`, "MVP'de yok".

## 2. Sistem
- **En basit çalışan çözüm:** katalogdaki component özelliklerinden state çıkaran kural motoru.
  Elenen: çizimi modele yorumlatmak (ücretli anahtar ister, sonucu tekrarlanabilir değil).
- **Veri ve state:** tek `Project` nesnesi; Zustand'da yaşar, IndexedDB'ye yazılır.
- **Sınırlar:** `src/core` saf fonksiyon; arayüz yalnızca onu okur.
- **Mutlu yol dışı:** bozuk proje dosyası Zod ile reddedilir, mevcut proje korunur; kayıt
  hatası üst çubukta görünür; çok büyük görüntü küçültülür.
- **En riskli varsayım:** çıkan state listesi geliştiriciye yeni bir şey söylüyor.

## 3. Doğrulama
- **Varsayım sınaması:** Alper geçmiş bir feature'ı çizer, listeyi yaşanan sürprizlerle karşılaştırır.
- **Bitti kanıtı:** `npm run verify` geçer (tip denetimi, birim testler, build, Playwright).
  Playwright boş projeden başlar: ekran ekler, component koyar, bağlar, eksik state'i görür,
  karar verir, oynatır, paketi indirip içeriğini denetler.
- **Yanıldığımızı nasıl anlarız?** Kullanıcı state'leri okumadan hepsine "standart" basıp geçiyorsa.

## Karar
- Onay: bekliyor · Sonuç: —
