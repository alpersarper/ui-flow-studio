# 15 dakikalık deneme

Amaç aracı gezmek değil, tek soruyu yanıtlamak: **bu araç sana unutacağın bir şeyi gösterdi mi?**
Bir ajanın ilk kullanıcı denemesinde yanıt "hayır" çıktı (`docs/trial.md`). Senin gerçek geçmişinle sınanması gerekiyor.

## Hazırlık (3 dk, aracı açmadan)
1. Geçmişte yaptığın ve geliştirmede sürpriz çıkaran bir feature seç. Şirket verisi, ekran görüntüsü ve gerçek
   adlar kullanma; genel adlarla çiz.
2. Kâğıda iki liste yaz: **A)** işe başlarken bildiklerin, **B)** sonradan sürpriz olanlar.

## Çiz (7 dk)
1. `npm install && npm run dev`, http://localhost:5180. Üstte **New**, sonra **Add your first screen**.
2. Kartta **Edit**. Soldan component seç, tuvale tıkla. Bir sürprizi barındıran en fazla 3 ekran çiz.
3. Component seçiliyken sağda **Selection** sekmesini aç, **Note** alanına alanları ya da kolonları yaz: `Columns: name, email, role`.
4. Sağdaki **States** listesini oku. Henüz karar verme; B listendekilerden hangileri var, işaretle.
5. Listede olmayanları **Add a question** ile ekle.
6. **Selection → Link to** ile ekranları bağla.

## Oynat ve paketi oku (3 dk)
1. **Play → Never answers**. Kullanıcı hatayı kaçıncı saniyede görüyor? Bekliyor muydun?
2. **Packet → spec.md**. "Open decisions" bölümü o günkü toplantının gündemi olabilir miydi?

## Karar (2 dk)

| Soru | Yanıt |
| --- | --- |
| B listesindeki kaç sürprizi **araç kendisi** söyledi? | .. / .. |
| Bunların kaçı "zaten herkes bilir" türünden? | |
| Hiç aklına gelmeyen bir şey söyledi mi? Ne? | |
| Play ya da paket, listenin söylemediği bir şey gösterdi mi? | |
| Bunu yarınki toplantıda açar mıydın? | |

**Nasıl yorumlanır**
- Sürprizlerin yarısından fazlasını araç söylediyse: fikir ayakta, sıradaki iş ikinci bir gerçek feature.
- Çoğunu yalnızca sen eklediysen: değer listede değil. Oynatma ve "karar verilmedi" takibi ürün olabilir, liste değil.
- Hiçbiri işe yaramadıysa: dur, geliştirmeye devam etme.

Yanıtları bu dosyaya yaz; sonraki plan buna göre yapılacak.
