# MVP planı

## Tek uçtan uca akış
1. **Yakala:** ekran ekle, ekran görüntüsü yapıştır ya da yükle (isteğe bağlı).
2. **Çiz:** üstüne katalogdan component yerleştir, not yaz, serbest çiz; her parça
   existing / new / change / remove olarak işaretli.
3. **Bağla:** component'ten hedef ekrana ok çek, koşul yaz.
4. **Kapsa:** kurallar component özelliklerinden gereken state'leri nedeniyle çıkarır. Karar
   verilmeyen kırmızı. Her biri: standardı kabul et / özel yaz / gerekçeyle atla.
5. **Oynat:** gecikme ve sonuç seç; ekran zaman çizelgesindeki state'lerden geçer. Kararı
   olmayan state'e gelince oynatıcı bunu açıkça söyler.
6. **Paketle:** spec, flow.json, states, components, acceptance; zip.

## MVP'de yok
Gerçek AI üretimi, çok kullanıcılı tahta, Miro/Excalidraw import, canlı DOM yakalama, varyant
karşılaştırma, MCP sunucusu, ekran × state PNG'leri, `useQuery` üretimi.

## Yığın
Vite, React 19, TypeScript, Tailwind 4, React Flow (akış), Zustand, Zod, IndexedDB. Sunucu yok.

## Modüller
| Klasör | Sorumluluk |
| --- | --- |
| `src/model` | Zod şemaları, tipler, component kataloğu |
| `src/core` | Saf mantık: state analizi, standart, zaman çizelgesi, paket üretimi |
| `src/store` | Proje state'i, undo/redo, kalıcılık |
| `src/board` | Ekranlar ve oklar (React Flow) |
| `src/editor` | Tek ekranı çizme ve state kararları |
| `src/preview` | Bir ekranı verilen state'te çizen renderer |
| `src/player` | Senaryo paneli ve oynatma |
| `src/packet` | Paket görünümü ve indirme |

## En riskli varsayım
Geliştirici, aracın çıkardığı state listesini "zaten biliyordum" değil "bunu unuturduk" diye
okuyacak. Ucuz sınama: gerçek bir geçmiş feature'ı 15 dakikada çiz, çıkan listeyi geliştirmede
gerçekten çıkan sürprizlerle karşılaştır.
