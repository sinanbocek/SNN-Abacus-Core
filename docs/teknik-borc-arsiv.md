# Teknik Borç Kütüğü — Arşiv (kapanan kalemler)

> Bu dosya **kapanmış** teknik borç kayıtlarını tutar. Açık borçlar için
> **`docs/teknik-borc.md`** dosyasına bakın.
>
> Buradaki kayıtlar yalnızca tarihçe değildir; bir sonraki benzer işte okunması
> gereken **ders** içerir. Kapanış biçimi: `~/.claude/standartlar/teknik-borc-standardi.md` → Kapanış.
>
> **Kayıt sayısı:** 14 · **Oluşturulma:** 2026-09-15

---

## Kapanan Kalemler

- **Kapanış:** 2026-11-29 — **TB-015: Firma adı düzelticisi bağlama bakmadan kısaltıyor ve tam unvanı saklamıyor.**
  - **Ne yapıldı (sade):** `text.company()` artık tam unvanı saklıyor; kelimeleri kısaltmıyor, yalnız boşluğu, harf düzenini ve şirket ekinin yazımını (`A.Ş.`, `Ltd. Şti.`) düzeltiyor. Kısa gösterim çağıranın işi (`text.abbreviationSteps`). Beş düzeltmenin beşi yapıldı: (1) `stored` tam; (2) `Sanayi`/`Ticaret` yalnız unvan sonundaki ek dizisinde ele alınıyor, "Sanayi Mahallesi", "Ticaret Odası" bozulmuyor; (3) `SAN.VE TİC.LTD.ŞTİ` gibi bitişik yazım parçalanıyor, alan adları bozulmuyor; (4) `T.C.` ve ünlüsüz büyük harf dizisi (`THY`, `PTT`) korunuyor; (5) `TYC` listeden çıktı. Üçüncü proje kanıtıyla (Talep #20, Furkan-Ambalaj-Teklif) kapsam genişledi: 52C (ASCII `A.S`, `LTD STI`, `SANAYI`, `TICARET` tanınır) ve 52E (`Ltd. Şti.` boşluklu; `abbreviationSteps` çıktısı dahil).
  - **Ölçülen sonuç:** Kabul örnekleri birebir tutuyor: `ÖRNEK AMBALAJ SAN.VE TİC.LTD.ŞTİ` → `Örnek Ambalaj San. ve Tic. Ltd. Şti.`, `KUZEY OTOMOTİV TİC.A.Ş.` → `Kuzey Otomotiv Tic. A.Ş.`, `DENEME GIDA SANAYI VE TICARET A.S.` → `Deneme Gıda Sanayi ve Ticaret A.Ş.` (ve `abbreviationSteps(...).pop()` → `Deneme Gıda San. ve Tic. A.Ş.`). Önce kırmızı: 44 test düştü, sonra kod. Kırıcı olduğu için MAJOR (5.0.0); GHS-Panel `.stored` kullanıyor.
  - **Bilinen sınır (kapatılmadı):** Ünlü içeren büyük harf dizisi (`ABC`) kelimeden ayırt edilemez, `Abc` yazılır (çekirdek tahmin etmez, madde 44C). `I`/`İ` belirsizliği (`ALI` → `Alı`) değişmedi (madde 52B ertelendi).
  - **Ders:** Aynı kusur üç projede ayrı ayrı görülünce (GHS-Panel, Proje-Nakit, Furkan) "kayıtta kısaltma" ile "gösterimde kısaltma" ayrımı tek cümleye indi: kayıt tam, gösterim ayrı işlev. Kapsam kayıt açılırken yazılan listeyle sınırlı kalmadı; ASCII yazım ve `Ltd. Şti.` boşluğu üçüncü projeden geldi.

- **Kapanış:** 2026-11-29 — **TB-013: `text.plate` çıktısındaki `yeniKayit` alanı Türkçe.**
  - **Ne yapıldı (sade):** Eski Türkçe alan `yeniKayit` silindi; İngilizce karşılığı `newRegistration` (4.4.0'da eklenmişti) kaldı. `.snn-kod-dili.json` içindeki geçiş istisnası da silindi.
  - **Ölçülen sonuç:** `plate()` çıktısında `yeniKayit` yok (testle çivili: `plate-new-registration.test.ts`, `result-shape.test.ts`). Kod dili tarayıcısı temiz. Kırıcı olduğu için MAJOR (5.0.0); GHS-Panel'de 6 kaynak ve 3 test satırı `yeniKayit` → `newRegistration` geçmeli (ölçüm 2026-09-24, yeniden ölçülmedi).
  - **Ders:** İki adımlı yeniden adlandırma (önce yeni ad + eski ad `@deprecated`, sonra MAJOR'da silme) tüketiciyi kırmadan işledi; istisna kaydının gerekçesine "kalıcı değil" yazmak silme işini unutulmaktan korudu.

- **Kapanış:** 2026-09-24 — **TB-014: Harf harf okunan kısaltmalar yanlış ek alıyor.**
  - **Ne yapıldı (sade):** Hiç ünlü içermeyen büyük harf kısaltmalar (THY, PTT, SGK, BMW) artık son harfin okunuşuna göre ek alıyor: "THY'de", "PTT'de". Çalışırken daha ciddi bir hata bulundu ve o da düzeltildi: "-aş" ile biten her ad (Kocataş, Karataş, BOTAŞ) şirket kısaltması "AŞ" sanılıyordu: "Ahmet Kocataş'ne".
  - **Ölçülen sonuç:** Otorite TDK Yazım Kuralları "Kısaltmalar" sayfası; oradaki 11 örneğin 11'i doğru (`BDT'ye`, `TDK'den`, `THY'de`, `TRT'den`, `TL'nin`, `ASELSAN'da`, `BOTAŞ'ın`, `NATO'dan`, `UNESCO'ya`, `AGİK'in`, `RTÜK'e`). Düzeltmeden önce `BOTAŞ'ın` da yanlıştı (`BOTAŞ'nin`). 11 mutasyonun 11'i kırmızı. Kayıt açılırken yazılan `SGK'da` beklentisi TDK'ye uymuyordu (TDK: K "ke", `TDK'den`). Sahip, halk okunuşunu ("ka") seçti: `SGK'da`, `TDK'dan` — sahip kararıyla istisna (`GERI-BILDIRIM-KAYDI.md` madde 44D). TDK'nın 11 örneğinden `TDK'den` bu yüzden bilerek farklı çıkıyor.
  - **Bilinen sınır (kapatılmadı, belgelendi):** Ünlü içeren ama harf harf okunan kısaltmalar (`ABD`, doğrusu `ABD'ye`) kelime gibi okunan kısaltmalarla (`AGİK`, `RTÜK`) aynı biçimde yazılıyor ve metinden ayırt edilemiyor. Çekirdek tahmin etmez; `GERI-BILDIRIM-KAYDI.md` madde 44C yeniden başvuru koşulunu taşıyor.
  - **Ders:** Beklenen değer bile kaynaktan okunmalı. Kaydı açarken `SGK'da`yı gündelik okunuştan yazdım, TDK tersini gösterdi; iki kaynak çelişince karar sahibe götürüldü ve sahip halk okunuşunu seçti. Ayrıca bir sorunun yanındaki kod okunmalı: "-aş" hatası TB-014'ün aradığı şey değildi ama aynı işlevin aynı parçasıydı ve müşteriye giden mesajı bozuyordu.

- **Kapanış:** 2026-09-19 — **TB-012: Kod dili standardına uyum yok: Türkçe tanımlayıcılar, turnike kurulmamış.**
  - **Ne yapıldı (sade):** Kapı kuruldu (yenilerin girişi kapandı) ve geçmiş temizlendi: kodda Türkçe adlar İngilizceye çevrildi, **yorumlar ve kullanıcıya giden yazılar Türkçe bırakıldı**. Geriye tek bir ad kaldı; o dışarıya açık olduğu için ayrı kayda alındı (TB-013).
  - **Ölçülen sonuç:** **163 geçiş / 37 ad → 19 geçiş / 1 ad** (%88 geçiş, %97 ad). Dosya adları da çevrildi (`giris-suzme.test.ts` → `input-filter.test.ts`, `suffix-sayi.test.ts` → `suffix-number.test.ts`). Her adımda `tsc` 0, `lint` 0, **1100 test** yeşil; kapsam 93,65/90,32/100/98,43.
  - **Ders (üç tane, üçü de ölçümle geldi):**
    1. **Düz metin toplu değiştirme bu işi yapamaz.** İlk deneme `sed` ile yapıldı, 1037 test geçti — ama Türkçe yorumlar bozuldu (*"toplam 1–2 birim sapar"* → *"sum 1–2 birim sapar"*). Testler bunu yakalamaz; yakalayan şey `git diff`'te yorum satırlarına bakmaktır. Yorum ve dizgileri koruyan bir araç yazıldı ve her koşumda "yorum satırı değişti mi" ölçüldü.
    2. **Araç iki kez sessizce yanlış yaptı, ikisini de ölçüm yakaladı.** (a) Şablon dizgisindeki `${...}` kod bölgesi atlandı → bildirim değişti, kullanım değişmedi, `tsc` kırıldı. (b) Düzeltildikten sonra `${kisa ? 'dk' : 'dakika'}` içindeki **kullanıcıya giden** `'dakika'` dizgisi değişti → `5 minuteWord önce`. İkincisini yalnız testler yakaladı. Kod dönüştüren bir araç yazarken "derleniyor" yeterli değildir.
    3. **Tarayıcının listesi kapsamı belirlemez.** Tarayıcı `math/index.ts`'te 6 ad işaretliyordu; dosyada 28 vardı (`fark`, `paylar`, `artik`, `akis`, `aday`…). İşaretlileri çevirip ötekileri bırakmak dosyayı yarı Türkçe bırakırdı. Kapsam dosyadan okunur, kapıdan değil.


- **Kapanış:** 2026-09-19 — **TB-001: Toplama, çıkarma ve çarpma bozuk sayıyı sessizce geçiriyor.** — ❌ **KAYIT GEÇERSİZ, borç değil**
  - **Ne yapıldı (sade):** Hiçbir şey; çünkü ortada bir eksiklik yokmuş. Bu davranış şartnamede **bilinçli bir karar** olarak zaten yazılıydı ve bir test onu zaten çiviliyordu. Kayıt, şartname okunmadan açılmış.
  - **Ölçülen sonuç:** `ABACUS-SPEC §2.2` → *"İlkel katman istisnası (`math`): `add`, `sub`, `mul`… sonlu olmayan girdide sonlu olmayan çıktı üretir (`add(NaN, 1) → NaN`). Bu IEEE-754 yayılımıdır ve **bilinçlidir**… Girdi doğrulaması **motor katmanının** sorumluluğudur."* O paragraf **2026-08-24**'te yazılmış (`b22ad05`); TB-001 ise **2026-09-15**'te açılmış — **üç hafta sonra**. Zorlayıcı test de vardı: `docs-claims.test.ts:104` `expect(math.add(NaN, 1)).toBeNaN()`.
  - **Ders:** Borç kaydı açmadan önce **şartnameyi oku.** "Denetim yok" ile "denetim bilinçli olarak burada değil" farklı şeylerdir; ikincisi borç değil mimaridir. Bu kayıt bir keşif turunda açılmış ve 4 gün P2 olarak açık durmuş. Keşif turu, belgeleri okumadan kod okursa **var olmayan borç üretir**.

- **Kapanış:** 2026-09-19 — **TB-004: 2016 öncesi tarihlerde saat bir saat kayıyor.** — ✅ **Bilinçli sınır olarak kabul, çivilendi**
  - **Ne yapıldı (sade):** Davranış değiştirilmedi. 2016 öncesi yaz saati bilgisini taşımak, yasaklı olan `Intl`'in yerine tarihsel bir saat dilimi veritabanı koymak demekti. Bunun yerine sınır **şartnameye yazıldı** ve **testle çivilendi** — artık kazara değişemez.
  - **Ölçülen sonuç:** `format('2015-01-15T12:00:00Z','time')` → `15:00` (gerçek `14:00`); `2015-07-15` → `15:00` (o dönem yaz saati yürürlükteydi, **doğru**); 2016 sonrası hepsi doğru; tarih biçimleri (`short`, `long`) etkilenmiyor. `ABACUS-SPEC §2.2`'ye normatif sınır paragrafı eklendi, `src/abacus/date/istanbul-offset.test.ts` (4 test) yazıldı. Mutasyonla sınandı: sabit UTC+2 yapılınca 3 test düştü.
  - **Ders:** "Belgelenmiş bilinçli sınır" demek, `AI-RULES §1`'e göre **yetmez**: kayıt dört gün boyunca yalnız bir kod yorumuna dayanıyordu, şartnamede yoktu ve hiçbir test korumuyordu. Zorlayıcısı olmayan sınır, sınır değil temennidir. Kapatırken eklenen asıl değer davranış değil, **çivi**.

- **Kapanış:** 2026-09-19 — **TB-011: Ata (Cumhuriyet) altınının saflık ve ağırlığı çekirdekte yok.** — ❌ **Red: kaynaksız sabit çekirdeğe girmez**
  - **Ne yapıldı (sade):** Değer çekirdeğe **eklenmedi**. Çekirdeğe giren bir sabit 8 projeye girer ve yanlışsa geri almak kırıcı sürüm demektir; dayanağını gösteremediğim bir sayıyı yazmadım.
  - **Ölçülen sonuç:** Resmî kaynak (`darphane.gov.tr`) **site izinlerince engelli**, açılamadı. Bu arada iki çelişki ölçüldü: (1) saflık **0,916** (çekirdek `PURITY[22]`) mı **0,917** (tüketici `ATA_SAFLIK`) mı belirsiz; (2) tüketicinin yorumu kaynak sayılamaz, çünkü aynı yorum *"24 Ayar = 1.000 saflık"* derken çekirdek `PURITY[24] = 0.995` kullanıyor ve gerekçesini belgeliyor — iki dosya 24 ayarda bile anlaşmıyor, ve 0,917'nin tek dayanağı o yorum.
  - **Yeniden başvuru koşulu:** Resmî kaynak (Darphane yayını ya da yürürlükteki mevzuat metni) gösterildiğinde. Tüketicinin kendi kodundaki sayı ya da ikincil kaynak **yeterli değildir** — `text.plate` dersi (ikincil kaynakların hepsi yürürlükten kalkmış bir maddeyi gösteriyordu, yalnız Resmî Gazete aslı doğruyu verdi).
  - **Ders:** Bir sabiti "herkes böyle biliyor" diye çekirdeğe yazmak, onu 8 projede **tek doğru** hâline getirmektir. Kaynak gösterilemiyorsa doğru karar, sabiti tüketicide bırakmaktır: orada yanlışsa bir projeyi etkiler, çekirdekte yanlışsa hepsini.


- **Kapanış:** 2026-09-19 — **TB-010: `money.parseNumber` Türkçe olmayan yazımları hata vermeden yanlış sayıya çeviriyor.** (P1)
  - **Ne yapıldı (sade):** Sayı okuyucu artık yalnız Türkçe yazımı kabul ediyor. Anlamadığı bir yazım gelince sessizce bir sayı uydurmuyor, "okuyamadım" diyor. Kırıcı bir düzeltme olduğu için sürüm **4.0.0**'a çıktı ve geçiş rehberi yazıldı.
  - **Ölçülen sonuç:** `parseNumber('1234.56')` v3'te **123456** (100 kat yanlış) → v4'te `null`. Aynı şekilde `'1.5'`→15, `'1e3'`→13, `'12abc34'`→1234, `'(1.210,50)'`→1210.5 (işaret kaybı) hepsi `null`. Türkçe yazımların **hiçbiri** değişmedi (`'1.234,56'`, `'1 234,56'`, `'1.250.000'`, `'-1.234,56'`, U+00A0 dahil). Test 1039 → **1074**; 31 vakalık sözleşme testi + 4 rehber testi. Kırmızı-önce doğrulandı (7 test kırmızıydı), mutasyonla sınandı (3 hane kuralı gevşetilince `expected 123 to be null`).
  - **Ders (üç tane, hepsi pahalıya mal olabilirdi):**
    1. **Etkiyi ölçmeden karar verme.** 8 tüketicinin 4'ü çağırıyordu (40 çağrı). Kırıcı olduğunun kanıtı tahminle değil ölçümle geldi: `SNN-Ihale-Maliyet` v3'ün **yanlış** davranışını bir teste yazmıştı (`decimalCell.test.ts:1-7`). Bir tüketici yanlış davranışa bilerek dayanıyorsa düzeltme MAJOR'dır.
    2. **Dilbilgisini uydurma, ölçülmüş olanı al.** Aynı tüketici sorunu zaten çözmüş, kendi kapısını yazmış ve yorumuna *"Çekirdeğe talep adayı"* diye not düşmüştü. Çekirdek o dilbilgisini aldı — böylece o projenin mevcut testleri kırılmadı. Kendi kurallarımı yazsaydım `'1 234,56'` (boşluklu binlik) kapsam dışı kalır ve onları kırardım.
    3. **`?? 0` zinciri düzeltmeyi zehirler.** İki tüketici sonucu `?? 0` ile sarıyor; onlarda v4 "yanlış sayı" yerine **0** üretecek ve toplam sessizce kayacak. Düzeltme tek başına yetmiyor; sürüm notunda ve rehberde ayrıca uyarıldı.


- **Kapanış:** 2026-09-19 — **TB-005: Dağıtılan lint kuralı "eksik değere sessizce sayı koyma" hatasını kaçırıyor.**
  - **Ne yapıldı (sade):** "Hesaplanamadı" cevabını uydurma bir sayıyla değiştirmeyi yasaklayan kural, artık kütüphaneyle birlikte dağıtılıyor ve yalnız sıfırı değil aranmış bir değere konan **her** sayıyı yakalıyor.
  - **Ölçülen sonuç:** Kural `eslint/index.js`'e taşındı (`SILENT_DEFAULT_GATES`), `configs.recommended` içine girdi; `INSTALL §6.2`'deki kopya kaldırılıp pakete yönlendirildi. Yakaladıkları ve **yakalamadıkları** programatik ESLint koşumuyla çivilendi (11 test): `GERI_GUN[kod] ?? 1`, `toMinor(v) ?? 0`, `liste[0] ?? -1`, `deger ?? 0` yakalanıyor; `opts?.digits ?? 1`, `options.digits ?? 2`, `deger ?? 'yok'` geçiyor. Sürüm 3.4.0.
  - **Ders:** İlk yazdığım geniş kural ("her sayısal literali yakala") **çekirdeğin kendi kodunda** yanlış alarm verdi: `opts?.digits ?? 1` (`unit/index.ts:112`) meşru bir seçenek varsayılanıdır. Kapıyı yazarken önce **kendi kodunda** koştur; yanlış alarm veren kapı tüketicide susturulur ve gerçek hatayı da kör eder. Ayrım şu çıktı: *aranmış/hesaplanmış değer* (çağrı sonucu, tablo araması) ile *çağıranın atlayabileceği seçenek* farklı şeylerdir. Kaydın yanlış bir iddiası da düzeltildi: kural `eslint/index.js`'te değil, `INSTALL` şablonundaydı.

- **Kapanış:** 2026-09-19 — **TB-008: Oturum günlüğü bir aydır güncellenmemiş.**
  - **Ne yapıldı (sade):** Dosya silindi. Kayıt tutma işini fiilen `GERI-BILDIRIM-KAYDI.md` (neden) ve `CHANGELOG.md` (ne) üstlenmişti; üçüncü ve eskiyen bir anlatı gereksizdi. Sahip kararı.
  - **Ölçülen sonuç:** `.agent/session_log.md` 18 Ağustos'tan beri değişmemişti ve "v1.1.0" diyordu. **Kayıtta yazmayan bir olgu ölçüldü: dosya git tarafından hiç izlenmiyordu** (`git ls-files .agent` → 0); `.agent` zaten `.gitignore`'daydı. Yani kayıt boyunca "depoda eski bir günlük var" sanılan şey, aslında yalnız yerel bir dosyaydı. Silme işlemi bu yüzden commit'te görünmez.
  - **Ders:** "Depoda şu dosya var" demeden önce `git ls-files` ile bak. Çalışma klasöründe durmak ile depoda durmak aynı şey değil; kayıt bir ay boyunca bu ayrımı yapmadan durdu.

- **Kapanış:** 2026-09-19 — **TB-009: Depoda ilk sürümden kalma eski bir commit mesajı dosyası duruyor.**
  - **Ne yapıldı (sade):** `commit_msg.txt` depodan silindi ve bir daha girmesin diye yok sayılanlar listesine eklendi. Sahip kararı.
  - **Ölçülen sonuç:** `git rm commit_msg.txt`; `.gitignore`'a `commit_msg.txt` eklendi. Dosya ilk sürüme ait "7 motor… 163 unit test" diyordu; gerçek **45 dosya / 1021 test**. Depo public olduğu için yanlış bilgi dışarıdan okunabiliyordu.
  - **Ders:** Geçici dosyayı silmek yetmez, yok sayılanlara da yazılır; yoksa bir sonraki oturumda aynı ad yeniden commit'lenir. Kayıttaki karşılaştırma sayısının kendisi de eskimişti (43/979 yazıyordu) — kayıtlara sayı yazarken ölçüm tarihini de yazmak gerekiyor.


- **Kapanış:** 2026-09-19 — **TB-003: İşlem hesaplama bölümünde geçersiz girdi kolları test edilmemiş.**
  - **Ne yapıldı (sade):** Yatırım hesaplarında "girdi bozuksa ne olur" durumlarını sınayan testler yazıldı. İki kol savunma amaçlı sanılıyordu; ölçünce **ulaşılabilir** oldukları çıktı ve gerçek örneklerle çivilendi.
  - **Ölçülen sonuç:** `trading-math` satır %85,93 → **%90,62**, dal %88,37 → **%91,86**. `opportunity.ts` satır %100. `position.ts` %82,35 → **%94,11**. Test 1013 → 1017. Kapsam eşikleri 90/85/98/95'ten **93/89/100/98**'e çekildi (eşiğin ısırdığı ayrıca sınandı: 95 yapılınca `ERROR: Coverage for statements (93.42%) does not meet global threshold (95%)`).
  - **Ders:** "Bu kol zaten ulaşılamaz" demeden **önce ölç.** `mul(1e-200, 1e-200)` taban aşımıyla **0** döndüğü için `denom <= 0` koruması gerçekten çalışıyor; `calculateThresholdDays(0.1, 1e-300)` da `ln` kolunu tetikliyor. **Kalan iki yer gerçekten ulaşılamaz** (`position.ts:34`, `opportunity.ts:20-27,40`): `div` yalnız bölen 0 iken `null` döner, o noktada bölen pozitif olduğu garantili. Bunları "kapsamak" ancak savunma kodunu silmekle olur; bilerek bırakıldı. Kaydın asıl tespiti — *genel eşik tek dosyaları korumuyor* — hâlâ geçerli; dosya bazlı eşik ayrı bir iş.

- **Kapanış:** 2026-09-19 — **TB-006: Ana teknik dokümanın başlığı eski sürümü gösteriyor.**
  - **Ne yapıldı (sade):** Belgenin başlığı güncel sürümü gösteriyor; ayrıca başlık ile paket sürümünü karşılaştıran bir test eklendi, böylece bir dahaki sürümde kendiliğinden eskimeyecek.
  - **Ölçülen sonuç:** `SNN-ABACUS-CORE-MOTOR-DETAYLARI.md:11` "v2.8 serisi" → **"v3.3 serisi"** (paket 3.3.0). Test `docs-claims.test.ts`'e eklendi; koruduğu mutasyonla doğrulandı: başlık v2.8'e döndürülünce `AssertionError: expected '2.8' to be '3.3'`.
  - **Ders:** Eskiyen bir sayıyı düzeltmek tek başına işe yaramaz — kayıt açıldığında fark 2.8↔3.1'di, kapanana kadar 2.8↔3.3'e **büyümüştü**. Düzeltmeyle birlikte onu yerinde tutan kapı da kurulmalı. Test dosyayı depodaki mevcut kalıpla (`?raw` içe aktarma, `kilavuz.test.ts`) okuyor; `node:fs` denendi ve `@types/node` olmadığı için `tsc` kırdı.

- **Kapanış:** 2026-09-19 — **TB-007: Bölme fonksiyonunun açıklaması koddan farklı şey söylüyor.**
  - **Ne yapıldı (sade):** Bölme işlevinin açıklaması düzeltildi: "bölünen" değil **bölen** sıfırsa boş sonuç döner. Açıklamaya örnek de eklendi.
  - **Ölçülen sonuç:** `div(0, 5)` → `0`, `div(1, 0)` → `null`. JSDoc artık kodla aynı şeyi söylüyor (`math/index.ts:27`).
  - **Ders:** Tek kelimelik bir belge hatası (bölen/bölünen) sessizdir: ne test ne lint yakalar, yalnız okuyan insanı yanıltır. Bu yüzden P3 sayıldı ama kapanması ucuzdu.


- **Kapanış:** 2026-09-19 — **TB-002: Harfleri Türkçesiz büyüten fonksiyon (`toAsciiUpper`) yok.**
  - **Ne yapıldı (sade):** Çekirdeğe, harfleri büyütürken Türkçe harflere dokunmayan bir işlev eklendi; şasi numarası, ürün kodu, IBAN öneki gibi alanlar artık doğru büyüyor. İş bu kayıt açıldıktan sonra **talep #7 kapsamında** yapıldı ve v3.3.0 ile yayımlandı; kayıt kapatılmayı bekliyordu.
  - **Ölçülen sonuç:** `src/abacus/internal/tr-case.ts:61` `toAsciiUpper` var (kayıt "0 geçiş" diyordu). `src/abacus/text/index.ts:119` dışa açıyor. `api-surface.test.ts:41` yüzeyde sınıyor. `CHANGELOG.md` v3.3.0 ve `SNN-ABACUS-CORE-MOTOR-DETAYLARI.md` (2 geçiş) belgeliyor. Kaydın "Çözüm yönü" maddelerinin **hepsi** karşılandı. Karar defterinde madde 33A.
  - **Ders:** Kayıt, işi yapan taleple (talep #7) aynı anda kapatılmadığı için **dört gün** yanlış bilgi taşıdı; issue #6 da açık kaldı. Bir talep bir TB'yi çözüyorsa, talebi işleyen PR **kütüğü de aynı commit'te** kapatmalı. Bu kayıt 2026-09-19'da ayrı bir denetimde yakalandı — denetim olmasa daha uzun sürerdi.


_Henüz kapanmış kayıt yok._
