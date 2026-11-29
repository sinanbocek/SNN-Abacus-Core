# Geçiş Rehberi — v4.x → v5.0.0

> Bu rehber `@snn/abacus-core` kullanan tüketici projeler içindir.
> Sürümün tam değişiklik listesi: [CHANGELOG.md](CHANGELOG.md).
> Kararın gerekçesi: [`GERI-BILDIRIM-KAYDI.md`](GERI-BILDIRIM-KAYDI.md) madde 46B (TB-015),
> madde 52A, 52C, 52D, 52E (talep #20) ve madde 45 (TB-013 adım 2).
>
> **Bu dosyadaki davranış örnekleri `text.company`, `text.phone` ve `text.plate` testleriyle
> (`src/abacus/text/company.test.ts`, `phone-444.test.ts`, `plate-new-registration.test.ts`) çivilidir.**

---

## Özet: üç değişiklik grubu

1. **`text.company(...)` artık tam unvanı saklar.** `stored` kelimeleri kısaltmaz; yalnız boşluğu,
   harf düzenini ve şirket ekinin yazımını (`A.Ş.`, `Ltd. Şti.`) düzeltir. `display` her zaman
   `stored` ile aynıdır. Kısa gösterim çağıranın işidir: `text.abbreviationSteps`.
2. **`text.plate(...).yeniKayit` alanı silindi.** Yerine `newRegistration` (4.4.0'dan beri var).
3. **`text.phone` 444 numarasını kabul eder.** `444 12 34` artık geçerli (`kind: 'special'`).

Hiçbir fonksiyon adı kalkmadı. Tek TypeScript hatası `yeniKayit` okuyan satırlarda çıkar;
`company` ve `phone` farkları **derleyici uyarısı vermez**, çıktı değişir.

## 1. `text.company`: tam unvan saklanır (madde 46B, 52A, 52C, 52E)

| Girdi | v4.x `stored` | v5.0.0 `stored` |
|---|---|---|
| `abc sanayi ve ticaret limited şirketi` | `Abc San. ve Tic. Ltd.Şti.` | `Abc Sanayi ve Ticaret Limited Şirketi` |
| `xyz inşaat anonim şirketi` | `Xyz İnş. A.Ş.` | `Xyz İnşaat Anonim Şirketi` |
| `Sanayi Mahallesi Muhtarlığı` | `San. Mahallesi Muhtarlığı` | `Sanayi Mahallesi Muhtarlığı` |
| `XYZ İNŞ.SAN.TİC.LTD.ŞTİ.` | `Xyz İnş.san.tic.ltd.şti.` | `XYZ İnş. San. Tic. Ltd. Şti.` |
| `T.C. ÇEVRE VE ŞEHİRCİLİK BAKANLIĞI` | `T.c. Çevre ve Şehircilik Bakanlığı` | `T.C. Çevre ve Şehircilik Bakanlığı` |
| `THY TEKNİK A.Ş.` | `Thy Teknik A.Ş.` | `THY Teknik A.Ş.` |
| `ÖRNEK AMBALAJ SAN.VE TİC.LTD.ŞTİ` | `Örnek Ambalaj San.ve Tic.ltd.şti` | `Örnek Ambalaj San. ve Tic. Ltd. Şti.` |
| `KUZEY OTOMOTİV TİC.A.Ş.` | `Kuzey Otomotiv Tic.a.ş.` | `Kuzey Otomotiv Tic. A.Ş.` |
| `DENEME GIDA SANAYI VE TICARET A.S.` | `Deneme Gıda Sanayı ve Tıcaret A.s.` | `Deneme Gıda Sanayi ve Ticaret A.Ş.` |
| `ÇINAR KARTON LTD STI` | `Çınar Karton Ltd Stı` | `Çınar Karton Ltd. Şti.` |
| `Örnek Ambalaj Ltd. Şti.` | `Örnek Ambalaj Ltd.Şti.` | `Örnek Ambalaj Ltd. Şti.` |

Ayrıca:

- `company(...).display` eskiden kısaltılmış `stored` ile aynıydı; şimdi tam `stored` ile aynı.
- `text.abbreviationSteps('… Limited Şirketi').pop()` sonu `Ltd.Şti.` değil `Ltd. Şti.` olur.
- `text.title('tyc grup')` eskiden `TYC Grup`, şimdi `Tyc Grup` (`TYC` korunan listeden çıktı).
- `Limited Şirketi` ve `Anonim Şirketi` `stored` içinde **tam kalır**; kısalması gerekirse çağıran yapar.
- `Sanayi` ve `Ticaret` yalnız unvanın sonundaki ek dizisinde (`... Sanayi ve Ticaret A.Ş.`)
  ele alınır; `Sanayi Mahallesi`, `Ticaret Odası` gibi adlar bozulmaz.

**Kim etkilenir:** `company(...).stored` ya da `.display` değerini veritabanına yazan, ekranda
gösteren ya da bir anahtar olarak kullanan her proje. GHS-Panel kullanıyor (aşağıda).

**Ne yapılır:**

- Eski kayıtlarla karşılaştırma ya da eşleştirme varsa, eski kısa yazımla yeni tam yazım
  **birbirine eşit çıkmaz**; kayıtları yeniden yazın ya da eşleştirmeyi buna göre değiştirin.
- Dar yerde kısa ad gerekiyorsa tam unvanı saklayın, yalnız gösterimde kısaltın:

```ts
const stored = text.company('abc sanayi ve ticaret limited şirketi').stored;
// 'Abc Sanayi ve Ticaret Limited Şirketi'  → veritabanına
const short = text.abbreviationSteps(stored).pop();
// 'Abc San. ve Tic. Ltd. Şti.'              → dar gösterim
```

### Bilinen sınır: tamamen büyük harfli girdi

Girdi tamamen büyük harfliyse, ünlü içeren bir harf dizisi (`ABC`) kısaltma değil kelime sayılır
ve `Abc` yazılır. Çekirdek bunu tahmin etmez (madde 44C). Ünlüsüz diziler (`THY`, `PTT`, `XYZ`)
ve `T.C.` korunur. `I`/`İ` belirsizliği değişmedi: `name('ALI IHSAN YILMAZ')` hâlâ
`Alı Ihsan Yılmaz` verir (madde 52B ertelendi); çözümü çağıranın kendi sözlüğüdür.

## 2. `text.plate`: `yeniKayit` silindi (TB-013 adım 2)

| | v4.x | v5.0.0 |
|---|---|---|
| `text.plate('34yk').yeniKayit` | `true` | `undefined`; TypeScript: "Property 'yeniKayit' does not exist" |
| `text.plate('34yk').newRegistration` | `true` | `true` |

**Kim etkilenir:** `yeniKayit` okuyan her kod. TypeScript derlemesi satırları gösterir.
`any` ile ya da `JSON` üzerinden okuyorsanız derleyici görmez; `grep` ile arayın.

**Ne yapılır:** alan adını değiştirin, değer aynıdır.

```ts
// önce
const gecici = text.plate(plakaMetni).yeniKayit;
// sonra
const gecici = text.plate(plakaMetni).newRegistration;
```

## 3. `text.phone`: 444 numarası (madde 52D)

| Girdi | v4.x | v5.0.0 |
|---|---|---|
| `text.phone('444 12 34')` (ayrıca `4441234`, `0444 12 34`, `+90 444 12 34`) | `{ valid: false, kind: null }` | `{ valid: true, kind: 'special', stored: '+904441234', display: '444 12 34' }` |
| `text.whatsapp('444 12 34')` | boş | boş (özel numara WhatsApp'a gitmez) |
| `mask.phone('444 12 34')` | — | `+90 4** ** 34` |

Etiket fiilî uygulamadır; BTK Ek-A1 aslına ulaşılamadı. Değişmeyenler: 0850 numaraları ve
10 haneli telefonlar.

**Kim etkilenir:** 444 numarasını geçersiz sayıp reddeden ya da boşa düşüren formlar.
`valid`'e göre dallanan her kod 444 için artık başka yola girer.

**Ne yapılır:** 444 için yerel bir ön işleminiz varsa silebilirsiniz. `stored` değeri
`+90` ile başlar ve 10 karakterdir (cep ve sabit hatlarda 13); `stored` uzunluğunu ya da
biçimini sabitleyen bir veritabanı kısıtı varsa 444 için kırılabilir, kontrol edin.

## Tüketici bazında yapılacaklar

### GHS-Panel

Ölçüm (salt okuma, 2026-11-29, ana çalışma ağacı):

| Yer | Ne | Yapılacak |
|---|---|---|
| `src/infrastructure/documentReader/bankReceipt/fields.ts:92` | `text.company(repaired).stored` (dekont adları) | Artık tam unvan gelir. Kısa ad gerekiyorsa `text.abbreviationSteps(...).pop()` |
| `yeniKayit` kullanan 6 kaynak satırı: `src/pages/QuoteGenerator/CustomerInfoCard.tsx` (1), `src/pages/QuoteGenerator/quoteState.ts` (2), `src/pages/QuoteGenerator/useQuoteOpportunities.ts` (1), `src/utils/vehicle/legacyPlateClassifier.ts` (1), `src/utils/vehicle/vehiclePlate.ts` (1) | `.yeniKayit` okunuyor | `.newRegistration` |
| `yeniKayit` kullanan 3 test satırı: `scripts/plaka-kuru/kuru.test.ts` (2), `src/utils/vehicle/vehiclePlate.test.ts` (1) | `.yeniKayit` okunuyor | `.newRegistration` |

Bu sayım kodu çalıştırmadan yalnız `grep` ile yapıldı. `package.json` pini
`#semver:^4.4.0`; elle `^5.0.0` yapılır.

### Furkan-Ambalaj-Teklif

- Yerel ön düzeltmelerden (`KISAYOL TB-002`, `src/lib/data-standard.ts`) unvan ve 444 için olanlar
  silinebilir; çekirdek aynı sonucu verir.
- `name("ALI IHSAN YILMAZ")` → `Ali İhsan Yılmaz` çözümü **yerelde kalır**: çekirdek hâlâ
  `Alı Ihsan Yılmaz` verir (madde 52B ertelendi). Bu satırı silmeyin.

### Ötekiler (`company`, `plate` ya da `phone` kullanan diğer projeler)

`grep -rn "text\.company\|text\.plate\|text\.phone\|yeniKayit" src/` ile bulun; bu üç gruptan
hangisine girdiğine bakın.

## Kurulum — major sürüm otomatik gelmez

`#semver:^4.x` ile bağlıysanız v5 size **kendiliğinden inmez**. Pin'i elle yükseltin:

```bash
npm install github:sinanbocek/SNN-Abacus-Core#semver:^5.0.0
```

## Kontrol listesi

- [ ] `grep -rn "yeniKayit" src/` → hepsi `newRegistration` olsun
- [ ] `text.company` çıktısını veritabanına yazan yerleri bulun; eski kısa yazımlı kayıtlarla eşleştirme var mı bakın
- [ ] Ekranda dar yer varsa `abbreviationSteps` ile gösterim kısaltması ekleyin
- [ ] 444 için telefon doğrulamanızı ve veritabanı kısıtlarınızı gözden geçirin
- [ ] Testlerinizi koşturun: `company` çıktısını çivileyen testiniz varsa kırılacaktır
