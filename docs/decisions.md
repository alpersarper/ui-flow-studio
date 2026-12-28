# Kararlar (Alper yokken alındı, itiraza açık)

| # | Karar | Gerekçe | Elenen | Geri almanın bedeli |
| --- | --- | --- | --- | --- |
| 1 | Kesit: çiz → bağla → kapsa → oynat → paketle | Ürünün özü kapsamı görünür kılmak | Çizimden AI ile UI üretmek | Düşük; önizleme `src/preview` arkasında |
| 2 | State'ler kural tabanlı çıkarılır | Anahtarsız, tekrarlanabilir, test edilebilir; her state nedenini söyler | Model çağrısı | Düşük; `analyzeScreen` arayüzü sabit |
| 3 | Akış için React Flow, ekran üstü çizim için kendi hafif katmanımız | Çizilen şey yapısal kalır (component, rect, niyet). MIT | tldraw (üretimde lisans anahtarı ister; 2026-12-29'da doğrulandı: `docs/competitors.md`), Excalidraw (serbest şekilleri yorumlamak gerekir) | Orta; `src/board` ve `src/editor` yeniden yazılır, model kalır |
| 4 | Bağımsız web uygulaması, sunucu yok, veri tarayıcıda | Tek komutla çalışır, şirket verisi dışarı çıkmaz | Miro/Excalidraw eklentisi | Orta; `core` ve `model` aynen taşınır |
| 5 | Arayüz ve paket İngilizce, dokümanlar Türkçe | Paketi ajan okuyacak; portfolyoda da kullanılır | Türkçe arayüz | Düşük-orta; metinler component'lerde gömülü |
| 6 | Önizleme genel component'lerle çizilir; gerçek kütüphane yalnızca metadata (ad, import, prop, trait) | Gerçek paketi yüklemek sandbox ister, geceye sığmaz | Sandpack/Vite sandbox | Düşük; renderer archetype'a göre ayrılmış |
| 7 | Zaman kuralları proje standardı; ekran yalnızca sapmayı gerekçesiyle tutar | Toplantıda yalnızca sapma konuşulsun | Her ekranda ayrı ayar | Düşük |
| 8 | Atlanan state gerekçe ister | Yoksa "atla" kırmızıyı söndürme düğmesine döner | Serbest atlama | Çok düşük |
| 9 | `mvp` dalında yerel commit; `main` yalnızca fikir notu | Toptan geri alma tek dal silmek | Doğrudan `main` | Yok |
| 10 | Çizilen happy path kararlı sayılır | Çizmek zaten karardır; sayılırsa kırmızı sayı şişer | "Filled" için de onay istemek | Çok düşük |
| 11 | Yazılmış ya da atlanmış karar, sebebine yeni component eklenince yeniden açılır; "standart" kararı açılmaz | Yanlış yeşil, eksik özellikten zararlı. Standart ise zaten hepsi için geçerli kural | Karar yalnızca state türüne bağlı | Düşük |
| 12 | İki sekmede son kaydeden kazanır, diğeri kaydetmeyi bırakır ve uyarır | Sessiz veri kaybını önler | Birleştirme | Düşük |
| 13 | New, ekibin kataloğunu ve zaman standardını korur; New/Sample/Open geri alınabilir | Standart projeye değil ekibe ait | Her seferinde sıfırdan, onay kutusuyla | Çok düşük |
| 14 | Component'ten çıkan koşulsuz ok "her zaman" demektir; ekranın kendisinden çıkan koşulsuz ok açık karardır | Tıklama zaten tetikleyicidir | Her ok için koşul zorunlu | Çok düşük |
| 15 | Mevcut ekran görüntüleri pakete girer | Ajan bugünkü ekranı görmeden değişikliği yapamaz. Paketi paylaşan, görüntüyü de paylaştığını bilmeli | Yalnızca proje dosyasında tutmak | Çok düşük |
| 16 | Cevap gelmeyen gönderim ayrı state: "Outcome unknown" | "Gönderilmedi" demek yanlış olabilir; istek ulaşmış olabilir | Submit failed içinde tutmak | Düşük |
| 17 | Notlardaki sorular açık karar sayılır; editörde "Add a question" | Feature'a özgü boşlukları kural değil insan bilir | Ayrı bir soru modeli | Düşük |
| 18 | Play'de "Start from" seçimi | Başka kapıdan girilen ekran (davet linki) oynatılamıyordu. Küçük de olsa yeni bir kontrol | Projenin başlangıç ekranını değiştirmek | Çok düşük |

## Bilerek yapılmayanlar
- **Parça başına ayrı karar:** aynı ekranda iki listenin "Empty" hali tek kararda, iki satır olarak yazılıyor. Gerçek
  çözüm veri modelini değiştirir; denemeden önce yapılmadı.
- **Rakipleri denemek:** analiz satıcı sayfalarına dayanıyor; Figr ve Mowgli hesap açıp denenmedi.
- **"Use standard for all" düğmesi duruyor:** hız için gerekli, ama okumadan geçmeyi de kolaylaştırıyor.
  Gerçek kullanımda herkes yalnızca buna basıyorsa ürün işe yaramıyor demektir.
