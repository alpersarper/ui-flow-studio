# Kararlar (Alper yokken alındı, itiraza açık)

| # | Karar | Gerekçe | Elenen | Geri almanın bedeli |
| --- | --- | --- | --- | --- |
| 1 | Kesit: çiz → bağla → kapsa → oynat → paketle | Ürünün özü kapsamı görünür kılmak | Çizimden AI ile UI üretmek | Düşük; önizleme `src/preview` arkasında |
| 2 | State'ler kural tabanlı çıkarılır | Anahtarsız, tekrarlanabilir, test edilebilir; her state nedenini söyler | Model çağrısı | Düşük; `analyzeScreen` arayüzü sabit |
| 3 | Akış için React Flow, ekran üstü çizim için kendi hafif katmanımız | Çizilen şey yapısal kalır (component, rect, niyet). MIT | tldraw (üretimde lisans anahtarı ister; güncel koşul doğrulanmadı), Excalidraw (serbest şekilleri yorumlamak gerekir) | Orta; `src/board` ve `src/editor` yeniden yazılır, model kalır |
| 4 | Bağımsız web uygulaması, sunucu yok, veri tarayıcıda | Tek komutla çalışır, şirket verisi dışarı çıkmaz | Miro/Excalidraw eklentisi | Orta; `core` ve `model` aynen taşınır |
| 5 | Arayüz ve paket İngilizce, dokümanlar Türkçe | Paketi ajan okuyacak; portfolyoda da kullanılır | Türkçe arayüz | Düşük-orta; metinler component'lerde gömülü |
| 6 | Önizleme genel component'lerle çizilir; gerçek kütüphane yalnızca metadata (ad, import, prop, trait) | Gerçek paketi yüklemek sandbox ister, geceye sığmaz | Sandpack/Vite sandbox | Düşük; renderer archetype'a göre ayrılmış |
| 7 | Zaman kuralları proje standardı; ekran yalnızca sapmayı gerekçesiyle tutar | Toplantıda yalnızca sapma konuşulsun | Her ekranda ayrı ayar | Düşük |
| 8 | Atlanan state gerekçe ister | Yoksa "atla" kırmızıyı söndürme düğmesine döner | Serbest atlama | Çok düşük |
| 9 | `mvp` dalında yerel commit; `main` yalnızca fikir notu | Toptan geri alma tek dal silmek | Doğrudan `main` | Yok |
