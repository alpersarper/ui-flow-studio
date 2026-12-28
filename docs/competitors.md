# Rakip analizi (erişim tarihi: 2026-12-29)

## Kısa sonuç: boşluk **kısmen** gerçek

- **Geniş iddia tutmuyor.** "Her ekranın state'leri + ekibin component'leri + ajana teslim" satılan bir şey. [Figr](https://docs.figr.design/llms.txt) edge case haritası çıkarıyor, loading/empty/error/success state'lerini geçiş oklarıyla tek akış panosunda gösteriyor ([3 Ağu 2026](https://docs.figr.design/changelog.md)), design system'i [Storybook'tan state'leriyle](https://docs.figr.design/design-system/storybook.md) alıyor ve [MCP ile ajana veriyor](https://docs.figr.design/export/mcp.md). [Mowgli](https://mowgli.ai/docs/full-design) spec'ten her ekranın her state'ini üretip `SPEC.md` + kodla teslim ediyor.
- **Dar kalan boşluk (incelenen sayfalarda bulunamadı):** (1) gerekli state'lerin kuralla, nedeniyle çıkarılması; (2) "karar verildi / verilmedi" defteri (standart, özel, gerekçeyle atla); (3) timeout ve gecikmenin ekran başına karar olup zaman çizelgesinde oynatılması; (4) AI, hesap ve sunucu olmadan yerelde çalışması. "Bulunamadı", "yok" demek değildir.
- **En güçlü karşı kanıt:** Figr ve Mowgli "unutulan state'leri göster" işini otomatik yapıyor ve fazlasını (hi-fi tasarım, kod) veriyor. Üstelik bedava yol var: Mowgli'nin [yapıştırılabilir denetim prompt'u](https://mowgli.ai/blog/ai-app-empty-error-loading-states) (13 Eyl 2026) ve Spec Kit'in [clarify komutu](https://raw.githubusercontent.com/github/spec-kit/main/templates/commands/clarify.md), aynı işi ekibin zaten kullandığı ajanda yapıyor. Geliştirici bizim aracı açmak için bir neden görmeyebilir.

## Tablo

Değerler: evet / kısmen / hayır / ? (= bulunamadı). "Karar kaydı": açık ve kapalı ürün kararlarının izlenmesi.

| Ürün | Bu iş için ne yapar | State | Zaman | Kendi comp. | Karar kaydı | Ajana teslim | Fiyat (USD) | Kaynak |
|---|---|---|---|---|---|---|---|---|
| Figr | Edge case haritası, state'li prototip | evet | ? | evet | kısmen | evet | 0; 32-39; 124-149/ay | [docs](https://docs.figr.design/llms.txt), [fiyat](https://figr.design/pricing) |
| Mowgli | Spec'ten tüm ekran ve state'ler | evet | ? | ? | kısmen | evet | 0; 12; 20; 49/ay | [docs](https://mowgli.ai/docs/export-and-hand-off), [fiyat](https://mowgli.ai/pricing) |
| UX Pilot | "State ve edge case'leri otomatik ekler" iddiası | kısmen | ? | ? | ? | ? | doğrulanamadı | [site](https://uxpilot.ai/) |
| Figma (agent, Make, MCP) | Eksik state denetimi, prototip | evet | kısmen | evet | ? | evet | Full seat 16'dan/ay | [gap finder](https://www.figma.com/solutions/ai-ux-gap-finder/), [fiyat](https://www.figma.com/pricing/) |
| FigJam AI | Ajanla akış diyagramı | ? | ? | ? | ? | evet | Figma planında | [blog, 28 Nis 2026](https://www.figma.com/blog/figjam-your-coding-agents-whiteboard/) |
| v0 | Kendi sisteminle çalışan UI | ? | ? | evet | ? | kısmen | 0; 30; 100/kullanıcı/ay | [docs](https://v0.app/docs/design-systems-2), [fiyat](https://v0.app/pricing) |
| Claude Design | Kendi sisteminle prototip | ? | ? | evet | ? | evet | tüm planlarda, Free dahil | [sayfa](https://claude.com/design) |
| Google Stitch | Prompttan ekran, DESIGN.md | ? | ? | kısmen | ? | evet | doğrulanamadı | [blog, 18 Mar 2026](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/) |
| tldraw Make Real | Çizimi çalışan UI'ya çevirir | ? | ? | ? | ? | ? | doğrulanamadı | [repo](https://github.com/tldraw/make-real) |
| Uizard | Prompttan ekran, React/CSS | ? | ? | kısmen | ? | ? | 0; 12; 39/ay | [fiyat](https://uizard.io/pricing/) |
| Builder.io | Kod tabanındaki component'leri indeksler | ? | ? | evet | ? | kısmen | 0; 24; 40/kullanıcı/ay | [docs](https://www.builder.io/c/docs/component-indexing), [fiyat](https://www.builder.io/m/pricing) |
| Miro | Ekranlardan prototip, MCP | ? | ? | ? | ? | evet | 0; 8; 20/üye/ay (yıllık) | [prototypes](https://miro.com/prototypes/), [fiyat](https://miro.com/pricing/) |
| Storybook | State başına story, test, ajan skill/MCP | kısmen | ? | evet | ? | evet | doğrulanamadı | [docs v11.1](https://storybook.js.org/docs/ai) |
| Stately | State machine tasarla ve simüle et | kısmen | evet | ? | ? | evet | 0; 33-39; ekip 167-199/ay | [fiyat](https://stately.ai/pricing) |
| GitHub Spec Kit | Spec, belirsizlik soruları | kısmen | ? | ? | evet | evet | doğrulanamadı | [şablon](https://raw.githubusercontent.com/github/spec-kit/main/templates/spec-template.md) |
| Kiro | Gereksinim, boşluk analizi, görevler | kısmen | ? | ? | ? | evet | 0; 20-200/ay | [docs](https://kiro.dev/docs/specs/analyze-requirements/), [fiyat](https://kiro.dev/pricing/) |

## Ürün notları

**Figr.** En yakın rakip. Mevcut ürüne feature eklerken [dokunulan ekranları bulup empty/loading/error state'lerini dolduruyor](https://docs.figr.design/what-figr-does/add-to-existing-journey.md). Edge case'ler [istek üzerine listeleniyor](https://docs.figr.design/getting-started/tutorial/map-edge-cases.md), hangisinin tasarlanacağına kullanıcı karar veriyor; MCP "neden"i sohbet geçmişinden veriyor. Yapılandırılmış açık karar takibi görmedim.

**Mowgli.** Soru formu → spec → her ekran ve state; her ekran tek `state` prop'lu React kodu. Ajan [mevcut kod tabanını içeri itebiliyor](https://mowgli.ai/docs/import-a-codebase). Ekibin kendi kütüphanesiyle üretim yaptığını gösteren sayfa bulamadım.

**UX Pilot.** Ana sayfada "Max" modu için state ve edge case ekleme iddiası var; hangi state'ler olduğu yazmıyor.

**Figma.** [Agent eksik state'leri ve akış kopukluklarını işaretlediğini söylüyor](https://www.figma.com/solutions/ai-ux-gap-finder/); [Make kit'leri npm paketinle çalışıyor](https://developers.figma.com/docs/code/bring-your-design-system-package) (Professional ve üstü); prototipte [`After delay` tetikleyicisi](https://help.figma.com/hc/en-us/articles/360040035834-Prototype-triggers) var. [MCP limitleri](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/): View/Collab koltuğu ayda 20 çağrıya kadar, Dev günde 200-600.

**FigJam AI.** Ajanlar MCP ile panoya akış çizip okuyabiliyor; state kapsamı için özel bir şey görmedim.

**v0.** [Design Systems 2.0](https://v0.app/docs/design-systems-2) npm paketi, repo, Figma ve Storybook'tan sistemi öğreniyor. State'ler ancak istenirse (Mowgli'nin rakip iddiası, [13 Eyl 2026](https://mowgli.ai/blog/ai-app-empty-error-loading-states)).

**Claude Design.** [GitHub'dan design system alıyor, Claude Code'a devrediyor](https://claude.com/blog/claude-design-stays-on-brand-for-daily-work) (17 Haz 2026). Ajan tarafındaki en kısa yol.

**Google Stitch.** MCP sunucusu ve dışa aktarım var; [DESIGN.md taslağı açık kaynak](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/) (21 Nis 2026). DESIGN.md tasarım kurallarını taşıyor.

**tldraw Make Real.** Demo niteliğinde: çiz, HTML al. Kapsam veya karar kavramı görmedim.

**Uizard.** Autodesigner 2.0 ücretli planlarda; özel marka kiti ve CSS/React teslimi var.

**Builder.io.** [Design system indexing](https://www.builder.io/c/docs/component-indexing) component, ikon ve token'ları koda eşliyor. State kapsamı bulunamadı.

**Miro.** [Prototip, yorum ve pano bağlamı MCP ile ajana gidiyor](https://miro.com/prototypes/). Ekip zaten Miro'daysa toplantı burada yapılıyor.

**Storybook.** Ajan gerçek component'leri kullanıp story ve test yazıyor. [Interaction test'ler](https://storybook.js.org/docs/writing-tests/interaction-testing) var olan state'leri doğruluyor; hangi state'in eksik olduğuna karar vermiyor gibi. Kod öncesi değil, kodla birlikte.

**Stately.** Zamanlama modelde birinci sınıf: [`after` gecikmeli geçişler](https://stately.ai/docs/delayed-transitions); [MCP](https://stately.ai/docs/mcp) var. State machine'i geliştirici kendisi modelliyor; ekran çizimi değil.

**Spec Kit.** Clarify taksonomisinde "Error/empty/loading states" açıkça var; en çok 5 soru soruyor, cevapları spec'e yazıyor. Şablonda `[NEEDS CLARIFICATION]` işareti ve Edge Cases bölümü var. Görsel değil.

**Kiro.** [Requirements-first akışı edge case ve hata davranışını](https://kiro.dev/docs/specs/feature-specs/requirements-first/) EARS biçiminde yazıyor; Analyze Requirements eksik edge case arıyor. Görsel değil.

**Küçük ama yakın.** [state-prototyping](https://github.com/Kevin-Umali/state-prototyping) (0 yıldız): state haritası, `afterMs` gecikmesi, hata simülasyonu, review notları; oynatıcımıza çok benziyor. [code-to-figma-ui-states](https://github.com/byby325/code-to-figma-ui-states) (2 yıldız): koddan state matrisi ve eksik edge case'ler. Ayrıca [Magic Patterns](https://www.magicpatterns.com/blog/introducing-design-system-agent) (10 Haz 2026) kendi design system'inle üretiyor.

## Konumlandırma için anlamı

- "State'leri gösteriyoruz" ve "kendi component'lerinle ajana paket" tek başına fark değil. Bunları başlık yapma.
- Savunulabilir çekirdek: **"Kimsenin karar vermediği şeyi gösterir ve karar verilene kadar kırmızı tutar."** Kural tabanlı, tekrarlanabilir, nedenli liste + gerekçeli atlama + yeniden açılan kararlar.
- Zaman çizelgesi ikinci fark adayı; state-prototyping ve Stately gösteriyor ki tek başına yeni değil.
- Kendi component'lerimiz yalnızca metadata (karar 6). Figr, v0, Claude Design gerçek component çiziyor; bu alanda gerideyiz, iddia etme.
- Tasarım üretme yarışına girme. Paket, Spec Kit / Kiro / Claude Code'a girdi olarak sunulabilir.
- Asıl sınama: aynı geçmiş feature'ı Figr ya da Mowgli, Claude Code + denetim prompt'u ve bizim araçla çıkar; gerçek sürprizlerle karşılaştır. Fark çıkmazsa boşluk yok demektir.

## tldraw lisansı (decisions.md satır 3)

Doğrulandı: SDK varsayılan olarak [yalnızca geliştirmede kullanılabilir](https://tldraw.dev/community/license); üretimde anahtar şart: 100 günlük deneme, ticari ya da takdire bağlı hobi lisansı (ticari olmayan iş, "made with tldraw" filigranı). Açık kaynak değil. Ticari fiyat [yayımlanmıyor](https://tldraw.dev/pricing) ("value-based", satışla görüşme, startup indirimi). Karar 3'teki ifade doğru.

## Doğrulanamayanlar

- Hiçbir ürün denenmedi (kayıt yok). Tüm özellikler satıcıların kendi sayfalarındaki beyan.
- Fiyatlar metin olarak çekildi; yıllık/aylık ayrımı ve krediler her üründe kontrol edilmedi. Figr plan adları ve yıllık/aylık eşlemesi sayfa düzeninden çıkarıldı. Stitch, UX Pilot, Make Real, Storybook, Spec Kit fiyatı okunamadı.
- Stitch dokümanları JavaScript ile yükleniyor, okunamadı; state desteği olabilir.
- Figma MCP'nin etkileşim/state annotation'larını ajana aktardığı birincil sayfada teyit edilmedi.
- UXMagic "Flow Mode" (state ve geçiş iddiası) yalnızca Mowgli yazısında görüldü; sayfasına erişilemedi.
- UXPin Merge, Subframe, Anima yalnızca arama özetinden biliniyor; tabloya alınmadı.
- Arama İngilizce ve sınırlıydı; kapalı beta ya da yeni ürünler kaçmış olabilir.
