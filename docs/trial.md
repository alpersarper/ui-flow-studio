# Deneme: "Invite a teammate"

Bir ajan, altı yıllık bir frontend geliştirici rolünde, aracı ilk kez kullandı; gerçek bir ekip denemesi değil.
Araçtan önce 56 maddelik kendi listem yazıldı. Sonuç: 4 ekran, 42 state (4'ü Filled), 10'u bilerek açık bırakıldı.
Ekran görüntüleri, `before.md` ve inen paket: `.scratch/trial/` (git dışında).

## 1. Takıldıklarım

### Ürün sorunları, bana maliyetine göre

1. **Feature'ın asıl soruları listede yok.** Davet ekranını çizdim; süresi dolmuş link, yanlış hesap, giriş yapmamış
   kullanıcı sorulur sandım. Genel "Not found" ve "No access" geldi. "Expired" diye ayrı state ekleyecek yer
   görmedim, hepsini "Not found" metnine sıkıştırdım. `16-invitation.png`, `22b.png`
2. **Cevap gelmeyen davete "Not sent" diyor.** Invite + "Never answers": 10 sn sonra "Not sent", "Your change was not
   saved". Oysa mail gitmiş olabilir. Ayrı bir "sonuç belirsiz" sorusu yok; "Submit failed" kararım yetti sayıldı,
   kabul ölçütü de ret ile zaman aşımını birleştiriyor. Yanlış güven veriyor. `36-invite-never.png`
3. **Bir ekranda state başına tek karar var.** Members ve Pending invitations'ın boş hali, Resend ve Revoke'un hatası
   ayrı kararlar; tek kutuya iki kural yazdım. "No members yet" ise yaşanamaz, listede hep sen varsın. `28-empty.png`
4. **Önizleme kendi kararımla çelişiyor.** "Hide Accept and Decline" yazdım; Play aynı anda iki düğmeyi ve "Back to
   the list"i gösteriyor. Davetlinin geri döneceği bir liste yok. `40.png`
5. **Çizim bu feature'a benzemiyor.** Members tablosunda şirket adları ve "$4,064.00", davette "Total $4,820.00" var.
   Selection'da kolon ayarı bulamadım. Etikete "email" yazınca Email alanı çıktı, "role" tanınmadı; bu bağ hiçbir
   yerde yazmıyor. Alanları Note'a yazmak gerektiğini ancak Packet'te anladım. `07-members.png`, `14-form-states.png`
6. **Decline hiçbir şey yapmıyor ve araç bunu söylemiyor.** Düz Button koydum, link vermedim. Ne kırmızı oldu ne
   "Open decisions"a girdi. Geliştirici pakette amacı yazmayan bir düğme görür. `16-invitation.png`, `spec.md`
7. **"Exists already" soru sayısını azaltmıyor.** Mevcut giriş formunu bağlam için ekledim, 7 karar istedi. Paketteki
   10 açık kararın 7'si bu ekrandan; gerçek açıklar arada kayboluyor. `30-signin.png`, `41-packet.png`
8. **Soru içeren notum açık karar sayılmadı.** "Does Resend extend the expiry and kill the old link?" yalnızca
   Notes altında duruyor. `10-note-typed.png`, `spec.md`
9. **Davetli tarafı Play'de erişilemez.** İki akış e-posta ile bağlı. Kartı seçip Play'e geçince eski ekran geldi;
   projenin start ekranını değiştirmem gerekti. `38.png`
10. **Görünmeyen "Set as start" tıklanıyor.** Seçmek için kart başlığının yanına tıkladım, start değişti. Yazı, üstüne
    gelince de görünmüyor; yalnızca kart seçiliyken çıkıyor. `38.png`, `43-all.png`

Küçükler: Board'da link çekilecek bir tutamaç göremedim, editörden bağladım (`19-crop.png`). "Not signed in" linki
Play'de ancak "Done. Your change was saved." sonrasında soruluyor (`40.png`).

### Benim otomasyon sorunlarım (ürüne yazılmaz)

Başlığı ve birkaç düğmeyi yanlış seçiciyle aradım; "Item is gone" ve hız düğmesini eski koordinatla ıskaladım.

### İyi çalışanlar

İlk ekrandan ilk listeye geçiş hızlı. State'e tıklayınca ekranda görmek, zaman çizelgesi ve "Nobody has decided what
happens here" uyarısı anlaşılır. Packet eksik amacı ve yazılmamış kolonları kendisi söylüyor.

## 2. Liste ne söyledi

| Araç söyledi, ben yazmamıştım | Canımı yakar mıydı? |
| --- | --- |
| 10 sn zaman aşımı + 1 otomatik deneme: kullanıcı hatayı 20. saniyede görür (`33-timeout.png`) | Evet, en iyi bulgu. Ama listeden değil Play'den geldi |
| Davet bulunamadığında Accept düğmesi ekranda kalıyor (`21-notfound.png`) | Evet. Bunu da liste değil önizleme gösterdi |
| Slow: 3 sn sonra mesaj ve Cancel. Offline: banner, kapanan düğmeler | Az |

"Never answers" bana davetin gidip gitmediğinin belirsizliğini de düşündürdü; araç bunu sormadı, yanlış cevapladı.

| Ben yazdım, araç hiç sormadı | |
| --- | --- |
| Davetli | Süresi dolmuş ya da iptal edilmiş link, yanlış hesap, oturum yok, kayıt, zaten üye, mail tarayıcısının linki tüketmesi |
| Form | Zaten üye, zaten davetli, kendini davet, koltuk sınırı, hız sınırı, rolün varsayılanı ve kimin kimi davet edebileceği |
| Bekleyenler | Resend süreyi uzatır mı, eski linki öldürür mü; o sırada kabul edilmiş davet; süresi dolan satır; geri dönen mail |
| Genel | Son sahip, iki yöneticinin aynı anda çalışması, odak ve ekran okuyucu, davet edene haber |

Kabaca 56 maddemin 16'sını araç da sordu; hepsi genel olanlardı (loading, boş, hata, geçersiz giriş, çift tıklama).

**Toplantıda atlayacağım gürültü:** giriş ekranının 7 state'i, üç ekranda ayrı ayrı Offline, Members için Empty, iki
kısa alan için Unsaved changes, Loading ve Submitting. Bunlara ekip bir kez karar verir.

**Hüküm: Hayır.** Liste, deneyimli bir frontend geliştiriciye bildiğinin ötesinde kayda değer bir şey söylemedi.
Unutmamak için iyi bir kontrol listesi. Feature'ı batıracak soruların hepsi benden geldi, araç onları yalnızca sakladı.
Bildiğimin ötesine geçen iki şey Play'den ve önizlemeden çıktı.

## 3. Yarın toplantıda kullanır mıydın, neden

**Kısmen.** Play'i açar, "Never answers" ile 20 saniyeyi gösterir, "ne yapalım?" diye sorardım; bunu bir dokümanla
anlatmak zor. Listeyi satır satır gezmezdim, dolar tutarlı üye tablosunu göstermezdim. Gündem `before.md` olurdu.
Paketi geliştiriciye verirdim ama önce elle düzeltirdim: kolonlar, Decline, Resend sorusu ve belirsiz gönderim.
Zaman çizelgeleri ve "Do not invent an answer" kuralı işe yarar; standart cümleler ekran ekran tekrar ediyor.

Fikrimi değiştirecekler: listeye kendi sorumu eklemek, iki parçaya ayrı karar vermek, belirsiz gönderimin sorulması.
