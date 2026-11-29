# SNN-Abacus-Core — Motor Detayları

> Bu belge SNN-Abacus-Core'un (`@snn/abacus-core`) **derin API referansıdır**: her motorun
> gerçek imzaları, davranışı, kenar durumları ve tüketici projeler için entegrasyon notları.
> Buradaki kod örnekleri `src/abacus/docs-claims.test.ts` ile çivilidir.
>
> **Hangi belgeyi okumalıyım?** Bir fonksiyonu **kullanmak** ve seçenekler arasında
> **karar vermek** için önce [KILAVUZ.md](KILAVUZ.md). Kenar durumları, sürüm geçmişi ve
> tasarım gerekçeleri için bu belge. Bağlayıcı kurallar için [ABACUS-SPEC.md](ABACUS-SPEC.md).
>
> **Sürüm:** v5.0 serisi · **Kod dili:** İngilizce · **Bağımlılık:** yalnız `decimal.js` (yalnız `math` içinde)

---

## Genel İlkeler (tüm motorlar)

- **Saf / I/O yok:** Hiçbir motor veri çekmez (fetch/DB/localStorage/env/fs yok). Kur, oran,
  tarih, sabit — hepsi **parametre** olarak verilir.
- **Para = kuruş bazlı tam sayı (integer minor unit):** `2323223` kuruş = 23.232,23 TL.
  Float ile para yasak. Tüketici float birim kullanıyorsa adapter'da `×100` (girişte) / `÷100`
  (çıkışta) gerekir.
- **decimal.js yalnız `math` içinde:** Diğer motorlar `math` primitiflerini kullanır.
- **Yuvarlama = half-up (Türkiye usulü), işaret korumalı:** `2,49→2` · `2,50→3` · `-2,5→-3`.
- **Hata sentineli işin türüne bağlıdır** (normatif tablo: `ABACUS-SPEC.md §2.1`):
  hesap → `null` · biçimlendirme → `'—'` · doğrulama → `false` ·
  normalizasyon → `{ valid: false, ... }` · metin dönüşümü → `''`.
  Gerçek `0` ile yokluk her zaman ayrılır. Sessiz `|| 0` / `?? 0` **yasaktır** ve
  ESLint `no-restricted-syntax` ile `error` seviyesinde engellenir.
  `math` ilkel katmanı istisnadır: `add`/`sub`/`mul`/`round`/`abs`/`floor` sonlu
  olmayan girdide sonlu olmayan çıktı üretir (IEEE-754 yayılımı); `NaN` asla
  `0`'a çevrilmez.
- **Namespace barrel:** `import { math, money, ... } from '@snn/abacus-core'`.

Barrel (kök `index.ts`) şu **13 motoru** açar:
`math`, `money`, `text`, `date`, `currency`, `validate`, `mask`, `tradingMath`,
`gold`, `silver`, `unit`, `period`, `collate`.

`src/abacus/internal/` altındaki modüller (`constants`, `patterns`, `tr-case`,
`money-format`) **dışa açık API değildir**; barrel üzerinden export edilmez.
Motorların ortak parçalarını tutarak hem tekrarı hem dairesel import'u önlerler.

---

## Motor: `math`

decimal.js kapsülü. Tüm para/oran aritmetiğinin temeli. IEEE-754 float tuzağını `String()`
köprüsüyle aşar (`Decimal(String(a))`). Varsayılan yuvarlama modu `ROUND_HALF_UP`.

**Bağımlılık:** `decimal.js` (core içinde yalnız burada import edilir).
**Ortak davranış:** Girdiler `number`; hesaplanamayan durumlarda ilgili fonksiyon `null` döner.

### `add(a: number, b: number): number`
İki sayıyı güvenle toplar (float köprülü). Örnek: `add(1000, 2500) → 3500`. IEEE-754 tuzağı
aşılır: `add(0.1, 0.2) → 0.3` (ham `0.1+0.2 = 0.30000...04` değil).

### `sub(a: number, b: number): number`
Güvenli çıkarma. Örnek: `sub(5000, 1500) → 3500`.

### `mul(a: number, b: number): number`
Güvenli çarpma. Örnek: `mul(150, 4) → 600`.

### `div(a: number, b: number): number | null`
Bölme. **Bölen `0` ise `null`** (sessiz hata yok). Örnek: `div(100, 8) → 12.5` · `div(10, 0) → null`.

### `round(x: number, d = 0): number`
Half-up yuvarlama, işaret korumalı. Ondalık basamak `d` (varsayılan 0). IEEE-754 tuzaklarını
aşar. Örnekler: `round(2.49) → 2` · `round(2.50) → 3` · `round(-2.5) → -3` · `round(-192.5) → -193`
· `round(1.005, 2) → 1.01` · `round(2.675, 2) → 2.68`.

### `abs(x: number): number`
Mutlak değer. Örnek: `abs(-2500) → 2500` · `abs(0) → 0`.

### `floor(x: number): number`
Taban (aşağı yuvarlama). Örnek: `floor(23.85) → 23` · `floor(23232.23) → 23232`.

### `mod(a: number, b: number): number | null`
Kalan. **Payda `0` ise `null`.** Örnek: `mod(2323223, 100) → 23` · `mod(2323250, 100) → 50` · `mod(100, 0) → null`.

### `ratio(pay: number, payda: number): number | null`
Katsayı (pay/payda). **Payda `≤ 0` ise `null`** (negatif dahil). Örnek: `ratio(300, 100) → 3`
· `ratio(5, 0) → null` · `ratio(5, -10) → null`.

### `equals(a, b, tolerance = 0): boolean`
Toleranslı eşitlik; sınır **dâhil** (`<=`). Float karşılaştırmasında `a === b`
yanıltıcıdır (`0.1 + 0.2 !== 0.3`); bu fonksiyon tuzağı görünür kılar.
`equals(0.1 + 0.2, 0.3) → false` · `equals(0.1 + 0.2, 0.3, 1e-7) → true`.
Sonlu olmayan girdi ve negatif tolerans `false` üretir (ayrı koruma yoktur —
`abs()` negatif olmaz, `NaN <= x` zaten false).

### `percentChange(current, previous): number | null`
İki ölçüm arasındaki **değişim** yüzdesi: `((yeni - eski) / eski) * 100`.
`percent(pay, payda)` ile karıştırmayın — o bir oranın yüzdesidir.
`percentChange(150, 100) → 50` · `percentChange(50, 100) → -50` · `percentChange(0.3, 0.1) → 200`
(ham aritmetik 199.99999999999997 verirdi).
**`previous <= 0` → `null`** (`percent` ile aynı kural): negatif/sıfır tabanda
işaret ters döner ve sessiz 0 "değişim yok" ile karışır.

### `percent(pay: number, payda: number): number | null`
Yüzde (pay/payda×100). **Payda `≤ 0` ise `null`.** Örnek: `percent(25, 100) → 25` · `percent(1, 0) → null`
· `percent(1, 3) → 33.333...` (`round(res, 4) → 33.3333`).

### `pow(base: number, exp: number): number | null`
Üs (base^exp). **`base < 0`, veya base/exp sonsuz/geçersizse `null`.** Örnek: `pow(2, 3) → 8`
· `pow(1.35, 1/365) → 1.000823...` · `pow(-2, 0.5) → null`.

### `log(x: number): number | null`
Doğal logaritma (ln). **`x ≤ 0` veya geçersizse `null`.** Örnek: `log(1.10) → 0.09531...`
· `log(0) → null` · `log(-5) → null`.

### `max(...values: number[]): number | null`
En büyük değer. **Boş dizi veya tüm değerler geçersizse `null`** (sonsuz değerler elenir).
Örnek: `max(1, 5, 10, 3) → 10` · `max(-10, 1) → 1` · `max() → null`.

### `irr(cashFlows: readonly number[], guess?): number | null` — v2.6.0

**İç verim oranı (Internal Rate of Return).** Nakit akışı dizisini sıfır bugünkü
değere eşitleyen **dönemsel** oranı bulur.

- `cashFlows[0]` bugünkü (0. dönem) akıştır, `cashFlows[t]` t. dönem akışıdır.
- **İşaret sözleşmesi:** giren para pozitif, çıkan para negatif — ya da tersi.
  Fonksiyon işaret yönünden bağımsızdır, yalnızca en az bir işaret değişimi arar.
- **Dönen değer dizinin dönem birimindedir.** Aylık akış verilirse AYLIK oran
  döner; yıllığa çevirmek çağıranın işidir: `math.pow(1 + r, 12) - 1`.

**Neden var:** Bir kredinin gerçek maliyeti yalnız faizden ibaret değildir; dosya
masrafı ve sigorta primi de nakit akışındadır. Yalnız faize bakan bir hesap,
%0 faizli ama 450 TL masraflı bir kredide **%0,00** gösterir — kullanıcı 450 TL
ödemiş olmasına rağmen. IRR bu sapmayı kapatır.

**`null` döner:** işaret değişimi yoksa (çözüm tanımsız) · 2'den az eleman ·
sonlu olmayan değer · kök arama aralığında kuşatılamazsa · yakınsamazsa.
İlk üçü tek bir işaret-değişimi kapısıyla elenir; ayrı korumalar bilinçli
olarak yoktur (mutasyon testi ölü olduklarını gösterdi).

```
irr([1000, -600, -600])   → 0.130662386...   (kapalı form: x = (√69-3)/6)
irr([1000, -500, -500])   → 0                (tam sıfır — maliyet yok)
irr([-100, 300])          → 2                (dönemsel %200)
irr([1000, 500])          → null             (işaret değişimi yok)
irr([1000])  · irr([])    → null
irr([1000, NaN])          → null
```

**Yöntem:** işaret değişimine dayalı ikiye bölme (bisection). Newton-Raphson
daha hızlıdır ama yatık akışlarda `r = -1` tekilliğine savrulabilir; bisection
kök kuşatıldığında yakınsamayı **garanti eder** ve finansal akış uzunluklarında
(yüzlerce dönem) ölçülebilir maliyeti yoktur.

⚠️ **Arama tavanı:** kök dönemsel **%100.000**'e kadar aranır. Ötesindeki kökler
bulunamaz ve **`null`** döner — sessiz yanlış sayı yerine. Bilinçli kapsam sınırı.

⚠️ **Birden çok kök:** akış ikiden fazla işaret değiştiriyorsa (Descartes işaret
kuralı) denklemin birden çok gerçek kökü olabilir. Fonksiyon **ilk bulduğu kökü**
döner — standart yaklaşımdır. Böyle akışlarda IRR anlamlı bir ölçüt değildir;
MIRR gerekir ve o ayrı bir fonksiyondur.

> **`npv` neden dışa açık değil?** IRR içeride NPV hesaplar, ama `npv` genel
> API'ye eklenmedi: tüketici raporu onu açıkça talep ETMEDİ ve AI-RULES §4.1
> Kural 3 gereği ("emin değilsen çekirdeğe alma") gerçek bir ekranda ihtiyaç
> doğmadan ad eklenmez. Gerçek ihtiyaç geldiğinde dışa açmak tek satırlık bir
> MINOR sürümdür.

### `allocate(total, weights, opts): number[] | null` — v3.1.0

**Havuz dağıtımı.** Tam sayı bir tutarı ağırlıklara orantılı böler; **sonuçların
toplamı tutara her zaman tam eşittir.**

```ts
type ResidualPolicy = 'largest-remainder';
interface AllocateOptions { residual: ResidualPolicy }   // zorunlu, varsayılan YOK
allocate(total: number, weights: readonly number[], opts: AllocateOptions): number[] | null
```

- `total`: **güvenli tam sayı** (alt birim). Negatif olabilir; sonuç işaret-simetriktir.
- `weights`: sonlu ve `>= 0`. **Tam sayı olmak zorunda değildir.** Ondalık yazımıyla
  okunur: `0.1` ikili yaklaşığıyla değil `0,1` olarak, `1e-7` ise `0,0000001` olarak.

**Neden var:** Her payı ayrı yuvarlamak toplamı havuzdan saptırır. Tüketicinin gerçek
9 kalemlik verisinde 1.000–50.000 EUR arası havuzların **%55,0**'ında, 20–55 kalemlik
sepetlerde **%77,2**'sinde. Sapma 1–2 cent ama sessizdir: birim fiyatların toplamı
teklif toplamını tutmaz.

**Yöntem:** en büyük kalan (Hamilton). Tam paylar tabana yuvarlanır; eksik birimler en
büyük kesirli kalandan başlayarak birer birer dağıtılır; eşit kalanda küçük indis önce.
Hesap **tam aritmetiktir** (`BigInt`): ağırlıklar ortak `10^k` ile tam sayıya
ölçeklenir, `q = T·W div S`, `kalan = T·W mod S`. 20 basamaklı `Decimal` bölmesi
~10^15 büyüklüğündeki havuzlarda artığı yanlış kaleme veriyordu (ölçüldü).

**Garantiler:** `Σ sonuç === total` · uzunluk korunur · her pay tam sayı · sıfır
ağırlık sıfır pay · belirlenimci · **`w[i] > w[j] → r[i] >= r[j]`**.

**Monotonluk ispatı:** `w[i] > w[j]` ise `exact[i] > exact[j]`, dolayısıyla
`q[i] >= q[j]`. `q[i] > q[j]` ise fark en az 1'dir, artık en fazla 1 ekler. `q[i] == q[j]`
ise `kalan[i] > kalan[j]` — tam aritmetikte bu eşitsizlik beraberliğe çökemez — ve `i`
sırada önce gelir.

⚠️ **Havuz büyüyünce bir kalemin payı azalabilir** (Alabama paradoksu). Yöntemin
bilinen özelliğidir, hata değildir. Monotonluk garantisi **tek dağıtım içindir**;
farklı havuz tutarları arasında yoktur.

### `amortize(principalMinor, ratePerPeriod, periods, opts): AmortizationRow[] | null` — madde 51B

**Eşit taksitli (annüite) ödeme planı.**

```ts
type AmortizeRemainder = 'last';
interface AmortizeOptions { remainder: AmortizeRemainder }   // zorunlu, varsayılan YOK
interface AmortizationRow { payment: number; interest: number; principal: number; balance: number }
```

- Taksit `P × r(1+r)^n ÷ ((1+r)^n − 1)`, kuruşa yarım yukarı; oran 0'da `P ÷ n`.
- Faiz her dönem `kalan bakiye × r`, kuruşa yarım yukarı.
- `'last'`: son taksit = son bakiye + o dönemin faizi; artık eksi de olabilir.
- Oran dönemsel ondalık. Vergi orana çağıran tarafından katılır (madde 10).

**Garantiler:** `Σ principal === principalMinor` · son `balance === 0` · her satırda
`payment === interest + principal`. Testler tüketicinin bağımsız cevap anahtarından
(8 vaka, Python `decimal`) yazıldı.

**Hassasiyet:** hesap 40 basamakla yapılır. 20 basamak büyük tutarda kuruş kararını
saptırıyordu (`amortize(3834990626521159, 0.00001, 4, …)` → `…549`, doğrusu `…548`).
40 basamak, dönemsel oran ≤ 0,1 ve ≤ 480 dönemde 20.000 rastgele vakada tam kesirli hesapla
aynı çıktı (ölçüldü).

`null`: anapara pozitif güvenli tam sayı değil · oran negatif ya da sonlu değil · dönem
1'den küçük ya da kesirli · politika tanınmıyor · bir tutar güvenli tam sayıyı aşıyor.

**`null` döner:** `total` güvenli tam sayı değilse · ağırlık sonlu değil ya da
negatifse · politika tanınmıyorsa · ağırlık toplamı 0 ise (boş dizi dahil — tek kapı;
ayrı boş dizi koruması mutasyon testiyle ölü bulundu).

```
allocate(100000, [6080, 8160, 12080, …, 3820800], LR) → [107, 144, 212, …, 67231]
allocate(10, [1, 1, 1], LR)            → [4, 3, 3]
allocate(-10, [1, 1, 1], LR)           → [-4, -3, -3]
allocate(1000, [1e-7, 2e-7], LR)       → [333, 667]
allocate(40, [160, 4, 136, 17], LR)    → [20, 1, 17, 2]
allocate(41, [160, 4, 136, 17], LR)    → [21, 0, 18, 2]
allocate(1000, [], LR)                 → null
allocate(100.5, [1, 2], LR)            → null
(LR = { residual: 'largest-remainder' })
```

> **Neden tek politika?** Artığın ilk/son/en büyük kaleme bindirilmesi de meşru
> tercihlerdir, ama gerçek bir ekran istemedi (AI-RULES §4.1 Kural 3). Seçenek zorunlu
> olduğu için yeni politika eklemek MINOR'dur — kırıcı değil.

### `ceil(x: number): number` — v2.7.0
Tavan / yukarı yuvarlama. `floor`'un simetriği: **`ceil(x) === -floor(-x)`**.
`ceil(2.1) → 3` · `ceil(2.9) → 3` · `ceil(-2.1) → -2` · `ceil(3) → 3`.

Yuvarlamanın üç yönünden ikisi (`round`, `floor`) zaten çekirdekteydi; bu
üçüncüsü. Onsuz tüketici ya ham `Math.ceil`e düşüyor ya da `-floor(-x)` hilesini
yazıp okuyanı düşündürüyordu.

Grafik ekseni kullanımı: `ceil(max / step) * step` — `ceil(1650000/100000)*100000 → 1700000`.

### `log10(x: number): number | null` — v2.7.0
**ONLUK** logaritma. **`x ≤ 0` veya geçersizse `null`** (`log` ile aynı kural).
`log10(1000) → 3` · `log10(1700000) → 6.230448921378274` · `log10(0) → null`.

⚠️ **`log(x) / log(10)` ile TAKLİT EDİLEMEZ — ve taklidi SESSİZCE YANLIŞTIR.**
`math.log` sonucunu `toNumber()` ile float'a düşürür; hassasiyet orada kaybolur
ve bölme onu geri getiremez. Tam onluk kuvvetlerde sonuç bir epsilon aşağıda
kalır:

| x | `div(log(x), log(10))` | `floor` | `log10(x)` | `floor` |
|---|---|---|---|---|
| 1.000 | `2.9999999999999996` | **2** ✘ | `3` | **3** ✔ |
| 1.000.000 | `5.999999999999999` | **5** ✘ | `6` | **6** ✔ |

Finansal arayüzde logaritmanın ana kullanımı **büyüklük mertebesi** bulmaktır ve
o her zaman 10 tabanındadır. Bir basamaklık kayma, ondan türetilen grafik eksen
adımını **on kat** yanlış yapar:

```ts
// taban = 10 ^ (floor(log10(max)) - 1)
math.pow(10, math.floor(math.log10(1000000) as number) - 1)  // 100000  ✔
// taklit ile aynı formül 10000 üretiyordu — on kat fazla çizgi
```

`decimal.js` 10 tabanını doğrudan hesapladığı için `log10`'da bu kayma yoktur.

### `math` — entegrasyon notları
- Bu motor saf sayısal; kuruş/birim ayrımı yapmaz — çağıran birim tutarlılığından sorumlu.
- Ham `Math.*` kullanan kod bu motora taşınabilir. **Half-up farkına dikkat:** JS `Math.round(-2.5) = -2`,
  ama `math.round(-2.5) = -3`. Bu bir davranış değişikliğidir; taşımada testle doğrulanmalı.
- `null` dönüş: ham bölme (`a/b`) `div`/`ratio`/`percent`'e geçerken `null` ele alma eklenmeli
  (eskiden `Infinity`/`NaN` dönen yerler artık `null`).

---

## Motor: `money`

TCMB kurallarına uygun para biçimlendirme. **Girdi kuruş bazlı tam sayıdır** (`2323223` kuruş
= 23.232,23 TL). Tüm aritmetik `math` motoru üzerinden (ham `Math.*`/`Intl`/`toLocale*` yok).

**Motor-içi bağımlılık:** `math` (add/sub/div/floor/mod/round) ve `text` (`numberToWords`, yalnız
`toWords` için). Yani `money` tek başına değil — `text` motoruna bağımlıdır.
**Ortak yokluk davranışı (v2.0.0):** `null`/`undefined`/`NaN` girdide
`format` / `percent` / `compact` / `fmtDecimalGrouped` / `toWords` → `'—'` (em-dash).
`parseNumber` bir hesap işidir ve `null` döner.

### `format(kurus: number | null | undefined, opts?: FormatMoneyOptions): string`
Kuruş tam sayısını para metnine çevirir.
`FormatMoneyOptions`:
- `kurus?: boolean` — kuruş göster (varsayılan `false`).
- `form?: 'symbol' | 'text'` — simge solda (`₺23.232`) veya kod sağda (`23.232 TL`); varsayılan `symbol`.
- `negative?: 'minus' | 'paren'` — negatifte `-₺..` veya `(₺..)`; varsayılan `minus`.
- `currency?: 'TRY' | 'USD'` — simge `₺`/`$`, kod `TL`/`USD`; varsayılan `TRY`.
- `zero?: 'plain' | 'symbol'` (v4.3.0) — sıfır tutarın yazımı. `'plain'` (varsayılan): `0,00`;
  `'symbol'`: `₺0,00`. Metin biçimi zaten işaretliydi (`0,00 TL`), değişmez. Karar: madde 39C.

**DİKKAT — isim çakışması:** `kurus` hem 1. parametredir (girdi tutarı, integer) hem de opsiyon
alanıdır (`opts.kurus`, "kuruş basamağı göster" boolean'ı). İkisi ayrıdır.

Örnekler:
- `format(2323223) → "₺23.232"` (varsayılan, kuruşsuz)
- `format(2323223, { kurus: true }) → "₺23.232,23"`
- `format(2323223, { form: 'text' }) → "23.232 TL"`
- `format(2323223, { form: 'text', kurus: true }) → "23.232,23 TL"`
- `format(-2323223, { negative: 'paren' }) → "(₺23.232)"`
- `format(-2323223) → "-₺23.232"`
- `format(0) → "0"` · `format(0, { kurus: true }) → "0,00"`
- `format(null) → "—"` · `format(undefined) → "—"`
- `format(100) → "₺1"` (100 kuruş = 1 TL) · `format(50, { kurus: true }) → "₺0,50"`
- `format(2323250) → "₺23.233"` (kuruşsuz gösterimde half-up: 23.232,50 → 23.233)
- `format(22075, { currency: 'USD' }) → "$221"` · `format(22075, { currency: 'USD', kurus: true }) → "$220,75"`

### `percent(value: number | null | undefined, digits = 1, opts?): string`
Yüzde biçimi. Ondalık ayraç virgül. Örnek: `percent(12.345, 1) → "%12,3"` · `percent(2.5678, 2) → "%2,57"`
· `percent(null) → "—"`.
**Hane sayısı (v3.0.0):** `digits` 0–20 arası bir tam sayı olmalıdır; aksi hâlde
(`1.5`, `-1`, `NaN`, `Infinity`, `21`) **`'—'`** döner. v2.x bu değerlerde hata
fırlatıyordu. `percent(4.3, -1) → "—"`.

**İşaret modu — `opts.sign` (v2.5.0):** `PercentSign = 'auto' | 'always' | 'never'`.

| Mod | Davranış | `-3.2` | `3.2` | `0` |
|---|---|---|---|---|
| `'auto'` (varsayılan) | eksi görünür, artı görünmez | `"-%3,2"` | `"%3,2"` | `"%0"` |
| `'always'` | artı da yazılır | `"-%3,2"` | `"+%3,2"` | `"%0"` |
| `'never'` | hiç işaret yazılmaz | `"%3,2"` | `"%3,2"` | `"%0"` |

Sıfıra hiçbir modda işaret eklenmez — sıfır ne artı ne eksidir.

`'never'`, yönü **renkle** (yeşil/kırmızı) anlatan finansal arayüzler içindir.
Onsuz tüketici `percent(abs(v), 1)` yazmak zorunda kalıyordu; o sarmalama
unutulunca eksi işareti kırmızı renkle üst üste binip çift olumsuzlama gibi
okunuyordu. İşaretsizleştirme **yuvarlamadan sonra** yapılır, bu yüzden
`percent(-0.04, 1, { sign: 'never' })` → `"%0"` (asla `"%-0"`).

**İşaret konumu — `opts.signPosition` (v2.9.0):** `'leading'` (**v3.0.0'dan itibaren varsayılan**) · `'inner'`.

| | `'leading'` (varsayılan, v3.0.0+) | `'inner'` (v2.x varsayılanı) |
|---|---|---|
| `percent(-4.3, 1, …)` | `"-%4,3"` | `"%-4,3"` |
| `percent(4.3, 1, { sign: 'always', … })` | `"+%4,3"` | `"%+4,3"` |

Yüzde işareti **TDK Yazım Kılavuzu** gereği sayıdan önce ve boşluksuz yazılır (`%25`);
TDK negatif yüzde için hüküm koymaz. `'leading'` **Unicode CLDR `tr-TR`** biçimidir
(tarayıcılar ve `Intl.NumberFormat` bunu üretir; CLDR 48.0 ile ölçüldü): eksi en başta
olduğu için tabloda yön ilk karakterden okunur. `'inner'` TDK kuralının negatif sayıya
harfiyen uygulanmasıdır ve eksi iki sembolün arasına sıkışır; v2.x çıktısını korumak
isteyen tüketici için vardır.

**Sabit ondalık — `opts.fixed` (v2.9.0):** `true` ise ondalık kısım her zaman `digits`
haneye tamamlanır: `percent(4.3, 2, { fixed: true }) → "%4,30"` ·
`percent(5, 2, { fixed: true }) → "%5,00"`. Tablolarda virgüllerin hizası içindir.
Varsayılanı `false`'tur.

Varsayılan konumla birlikte tam CLDR Türkçe biçimini verir:
`percent(-4.3, 2, { fixed: true }) → "-%4,30"`.

⚠️ **v3.0.0 kırıcı değişiklik:** varsayılan konum `'inner'`'den `'leading'`'e geçti.
Göç: [`MIGRATION-v3.md`](MIGRATION-v3.md). Karar: [`GERI-BILDIRIM-KAYDI.md`](GERI-BILDIRIM-KAYDI.md) (madde 24).

**Bilinçli CLDR farkı:** CLDR'nin varsayılan işaret gösterimi `-0,04`'ü bir hanede
`"-%0"` yazar; çekirdek sıfıra hiçbir modda işaret koymaz ve `"%0"` yazar (CLDR
`exceptZero` ile aynı). Binlik ayraç da uygulanmaz: CLDR `%1.234,5`, çekirdek `%1234,5`.

`showPositiveSign?: boolean` **@deprecated (v2.5.0)** — `sign: 'always'`
karşılığıdır, geriye dönük uyum için korunur. **`sign` verilirse yok sayılır.**

### Para birimi (v2.2.0) — VERİ, kod değil

`FormatMoneyOptions.currency` yerleşik bir kod **veya** tam tanım nesnesi alır:

```ts
interface CurrencyDef { code: string; symbol: string; text: string; minorDigits: number }
```

Yerleşikler: `TRY` (₺/TL) · `USD` ($/USD) · `EUR` (€/EUR) · `GBP` (£/GBP) — hepsi 2 haneli.
`money.knownCurrencyCodes()` bu listeyi döner.

```ts
money.format(123456, { kurus: true, currency: 'EUR' })   // "€1.234,56"
money.format(123456, { kurus: true, currency: { code:'AZN', symbol:'₼', text:'AZN', minorDigits:2 } })
```

**Ayraçlar her zaman Türkçedir** (bkz. ABACUS-SPEC §2.0). Farklı ondalık haneli
birimler desteklenir: JPY (0 hane) → `¥1.234`, KWD (3 hane) → `KD1.234,567`.
Tanınmayan kod → `'—'`.

⚠️ `parse` alt birim hanesini **2 kabul eder**; yerleşik dört birim de 2 hanelidir.
JPY/KWD gibi birimler `format` ile üretilebilir ama `parse` ile okunamaz — bilinçli
kapsam sınırı, testle çivilenmiştir.

### `formatMajor(amountMajor, opts?): string`
ANA BİRİMDEKİ sayıyı biçimlendirir (kuruş değil). Alt birime çevrim `math` üzerinden.
`formatMajor(1234.56, { kurus: true })` → `"₺1.234,56"` · geçersizde `'—'`.

### `FormatMoneyOptions.digits` — hane sayısını geçersiz kılma (v2.6.0)

Yerleşik bir para biriminin **yalnız** ondalık hane sayısını değiştirir; simgesi
ve metin kısaltması çekirdekte kalır.

```ts
money.formatMajor(1.2345, { currency: 'TRY', digits: 4, kurus: true })  // "₺1,2345"
money.format(12345, { currency: 'TRY', digits: 4, kurus: true })        // "₺1,2345"
```

Önceden bunun tek yolu tanımın tamamını yeniden yazmaktı — yani çekirdeğin
sahip olduğu iki veriyi (`₺` ve `TL`) tüketiciye kopyalatmaktı:

```ts
// v2.5.0'da yapmak zorunda kalınan (artık gereksiz):
money.formatMajor(1.2345, { currency: { code:'TRY', symbol:'₺', text:'TL', minorDigits:4 } })
```

- Geçerli aralık **0..4 arası tam sayı**; dışında `'—'` döner (sessizce yok sayılmaz).
- Tüketicinin verdiği tam tanımın hanesini de geçersiz kılar.
- `formatMajor`'da alt birime çevrim de bu hane sayısıyla yapılır; yoksa 1,2345
  önce kuruşa yuvarlanır ve dört haneli çıktı anlamını kaybederdi.

⚠️ `money.parse` alt birim hanesini **2 kabul eder**; `digits` ile üretilen dört
haneli çıktı `parse` ile geri okunamaz. Bu, JPY/KWD için zaten var olan kapsam
sınırının aynısıdır.

> ⚠️ **ALT BİRİM / ANA BİRİM AYRIMI — en sık yapılan hata.** `format` ve
> `compact` **alt birim** (kuruş), `formatMajor` ve `compactMajor` **ana birim**
> (lira) okur. Aynı sayı iki kapıda 100 kat farklı sonuç verir:
> `formatMajor(1500) → "₺1.500"` ama `format(1500) → "₺15"`. Hata SESSİZDİR —
> ekranda makul görünen yanlış bir sayı çıkar. Çekirdek bu riski tüketicinin
> derleme hattına bağlayan bir ESLint yapılandırması yayınlar; bkz.
> [Yayınlanan ESLint yapılandırması](#yayınlanan-eslint-yapılandırması).

### `toMinor(major: number, currency?): number | null`
`parse`'ın **sayısal ikizi**: sayıyı alt birime çevirir. `toMinor(1234.56)` → `123456`
· `toMinor(19.99)` → `1999` (ham `19.99*100` = 1998.9999999999998)
· `toMinor(551.875)` → `55188` (half-up) · geçersizde **`null`** (sessizce 0 değil).

### `formatMinorInput(minor, digits = 0): string`
Giriş kutusunda gösterilecek **sade** metin (simge/kod yok). `parse` ile gidiş-dönüş
uyumludur. `formatMinorInput(123456, 2)` → `"1.234,56"` · geçersizde `'—'`.
`digits` 0–4 arası tam sayıdır (alt birim hanesi); dışında `'—'`.

### `decimal(value, digits = 1): string`
Düz ondalık gösterim, ondalık ayracı virgül; gereksiz sıfır eklenmez.
`decimal(2.5)` → `"2,5"` · `decimal(3)` → `"3"` · geçersizde `'—'`.
**Hane sayısı (v3.0.0):** `digits` 0–20 arası bir tam sayı olmalıdır; aksi hâlde
(`1.5`, `-1`, `NaN`, `Infinity`, `21`) **`'—'`** döner. v2.x bu değerlerde hata
fırlatıyordu. `decimal(2.5, 1.5)` → `"—"`.

### `ratio(value): string`
`decimal`'in çifti: iki ondalık + `"x"`. `ratio(8.712)` → `"8,71x"` · geçersizde `'—'`.

### `parse(text: string | null | undefined): number | null`  — GİRİŞ KAPISI
`format`'ın **aynası**: Türkçe biçimli para metnini **kuruş tam sayısına** çevirir.
Kuruşa çevrim `math` üzerinden yapılır, bu yüzden elle `× 100` yapmanın ürettiği
float hatası oluşmaz (`parseNumber('19,99') * 100` = 1998.9999999999998; `parse('19,99')` = 1999).

Kabul edilenler = `format`'ın ürettiği tüm biçimler:
`"₺23.232"` · `"₺23.232,23"` · `"-₺23.232"` · `"(₺23.232)"` · `"23.232 TL"` · `"$220,75"` · `"220,75 USD"` · `"0"` · `"0,00"`

**Kapalı hoşgörü listesi:** baştaki/sondaki boşluk · simge yazılmamış olabilir
(`"1.234,56"`) · binlik ayraç yazılmamış olabilir (`"1234,56"`) · tek ondalık hane
(`",5"` = 50 kuruş).

**Reddedilenler:** İngilizce biçim (`"1,234.56"`) · bozuk binlik gruplama (`"1.23"`)
· ikiden fazla ondalık (`"1,234"`) · tanınmayan para birimi (`"1.234,56 XYZ"`)
· çöp/boş/null. Negatif sıfır dönmez.

### `parseNumber(val: string): number | null`
Binlik-ayraçlı metni ham sayıya çevirir (nokta binlik, virgül ondalık).
**Çözümlenemeyen girdide `null` döner** (v1.1.0'da `0` dönüyordu; bu, "değer yok"
ile "değer sıfır"ı karıştırıyordu — rapor B5).
Örnek: `"23.232,50" → 23232.5` · `"1.234,56" → 1234.56` · `"-1.234,56" → -1234.56`
· `"0" → 0` (gerçek sıfır) · `"abc" → null` · `"" → null` · `"-" → null`.

### `fmtDecimalGrouped(value: number | null | undefined, digits = 0): string`
Ondalıklı sayıyı binlik-ayraçlı (nokta) + ondalık (virgül) gösterir; sondaki sıfırları korur.
**Yoklukta `'—'`** (v1.1.0'da `'0'` dönüyordu — rapor B5).
Örnek: `fmtDecimalGrouped(47.89, 4) → "47,8900"` · `fmtDecimalGrouped(34.5, 4) → "34,5000"`
· `fmtDecimalGrouped(70000.5, 2) → "70.000,50"` · `fmtDecimalGrouped(0) → "0"` (gerçek sıfır)
· `fmtDecimalGrouped(null) → "—"` · `fmtDecimalGrouped(NaN) → "—"`.
**Eksi işareti (madde 49):** -1 ile 0 arasında da korunur: `fmtDecimalGrouped(-0.5, 1) → "-0,5"`.
Sıfıra yuvarlanan değerde eksi yazılmaz: `fmtDecimalGrouped(-0.4, 0) → "0"`. Bu sürümden önce
`"0,5"` yazıyordu; `formatMinorInput(-50, 2)` de aynı yoldan `"0,50"` veriyordu.
**Hane sayısı (v3.0.0):** `digits` 0–20 arası bir tam sayı olmalıdır; aksi hâlde
(`1.5`, `-1`, `NaN`, `Infinity`, `21`) **`'—'`** döner. v2.x bu değerlerde hata
fırlatıyordu. `fmtDecimalGrouped(4.3, -1) → "—"`.

### `formatGroupedInput(raw: string, opts?: GroupedInputOptions): string`
Serbest ondalık giriş kutuları için canlı biçimlendirme (kullanıcı yazarken). Örnek: ham girişten
binlik-ayraçlı çıktı üretir; boş girişte `''`. Seçenekler:

- `dotAsDecimal?: boolean` (v4.1.0) — nokta tuşu ondalık ayracı sayılır. TAKAS: bu kutuda
  binlik ayracı olarak nokta yazılamaz (`'1.234'` → `'1,234'`). Karar: madde 37, 38.
- `previous?: string` (v4.2.0) — kutunun önceki metni. Kontrollü kutuda `dotAsDecimal` ile
  **zorunludur**: yoksa kutunun kendi binlik noktası bir sonraki tuşta ondalık sanılır
  (`8.534` + `0` → `8,5340`). Önceki metin fonksiyonun kendi çıktısı değilse yok sayılır.
  Karar: madde 40A.
- `maxDigits?: number` (v4.2.0) — virgülden sonra en çok hane (0–20); fazlası kesilir,
  yuvarlanmaz. `0` tam sayı kutusudur. Geçersiz değerde `'—'`. Karar: madde 40B.

### `toWords(kurus: number, opts?: ToWordsOptions): string`
Çek/sözleşme "Yalnız..." tutar yazısı. Girdi kuruş. `ToWordsOptions.spaced?: boolean` (boşluklu yazım).
Negatifte **"Eksi"** ibaresi "Yalnız"dan SONRA gelir (v2.0.0; v1.1.0'da `-` işareti
"Yalnız"ın önüne geliyordu ve bu Türkçede geçersizdi).
`NaN` / `Infinity` / ondalıklı kuruş girdisinde `'—'` döner.
`text.numberToWords`'e bağımlıdır; ölçek tavanı **Katrilyon** (10^15), güvenli tam sayı
sınırının ötesinde `'—'`.
Örnekler:
- `toWords(32000000) → "Yalnız ÜçYüzYirmiBinTürkLirası"`
- `toWords(334533454) → "Yalnız ÜçMilyonÜçYüzKırkBeşBinÜçYüzOtuzDörtLiraElliDörtKuruş"`
- `toWords(100) → "Yalnız BirTürkLirası"` · `toWords(150) → "Yalnız BirLiraElliKuruş"`
- `toWords(0) → "Yalnız SıfırTürkLirası"` · `toWords(1) → "Yalnız SıfırLiraBirKuruş"`
- `toWords(334533454, { spaced: true }) → "Yalnız Üç Milyon Üç Yüz Kırk Beş Bin Üç Yüz Otuz Dört Lira Elli Dört Kuruş"`
- `toWords(-15000) → "-Yalnız YüzElliTürkLirası"`

### `compact(kurus: number | null | undefined, opts?: CompactMoneyOptions): string`
Büyük tutar kısaltma. `CompactMoneyOptions`:
- `style?: 'K/M' | 'B/Mn/Mr'` — bin/milyon/milyar birim etiketi; varsayılan `K/M`.
- `form?: 'symbol' | 'text'`.
- `digits?: number` (v4.3.0) — kısaltılmış değerin **sabit** ondalık hanesi (0–20; dışında `'—'`).
  Verilmezse en çok 2 hane, sondaki sıfır atılır. Karar: madde 39D.
- `minScale?: 'thousand' | 'million' | 'billion'` (v4.3.0) — kısaltmanın başladığı ölçek;
  altındaki tutar tam yazılır. Varsayılan `'thousand'`. Karar: madde 39D.
- `zero?: 'plain' | 'symbol'` (v4.3.0) — `'symbol'` ile sıfır `₺0` (metin biçiminde `0 TL`).

**1.000 TL altı** (ya da `minScale` eşiğinin altı) kısaltmasız standart `format`'a düşer.
Yuvarlama sonucu üst ölçeğe ulaşırsa terfi eder (ör. 999.999 TL → ₺1M). **En üst ölçek
milyardır**; trilyonlar milyar cinsinden yazılır (`₺2000B`). v4.3.0 öncesinde varsayılan
stilde 1 trilyon ve üstü yanlışlıkla milyona terfi ediyordu (`₺2M`, madde 41). Örnekler:
- `compact(123456789) → "₺1,23M"` · `compact(123456789, { style: 'B/Mn/Mr' }) → "₺1,23Mn"`
- `compact(100000000) → "₺1M"` (gereksiz sıfır yok) · `compact(150000000) → "₺1,5M"`
- `compact(1234500) → "₺12,35K"` · `compact(1234500, { style: 'B/Mn/Mr' }) → "₺12,35B"`
- `compact(100000000000) → "₺1B"` (K/M) · `compact(100000000000, { style: 'B/Mn/Mr' }) → "₺1Mr"`
- `compact(50000) → "₺500"` (1.000 TL altı, normal format) · `compact(-123456789) → "-₺1,23M"`
- `compact(0) → "0"` · `compact(null) → "—"` · `compact(123456789, { form: 'text' }) → "1,23M TL"`
- Ölçek sınırı: `compact(99999900) → "₺1M"` · `compact(99999990000) → "₺1B"` · `compact(99990000) → "₺999,9K"` (atlamaz)
- Sabit hane: `compact(120000000, { style: 'B/Mn/Mr', digits: 2 }) → "₺1,20Mn"`
- Alt ölçek: `compact(150000, { style: 'B/Mn/Mr', minScale: 'million' }) → "₺1.500"`
- Sıfır: `compact(0, { zero: 'symbol' }) → "₺0"` · en üst ölçek: `compact(200000000000000) → "₺2000B"`

### `compactMajor(amountMajor, opts?): string` — v2.5.0
`compact`'in **ana birim** ikizi; `format` / `formatMajor` çiftiyle simetriktir.
Aynı `CompactMoneyOptions` seçeneklerini alır.

Grafik ekseni gibi tutarları ana birimde tutan her yerde tüketicinin
`compact(money.toMinor(v) ?? 0, opts)` çevrimini elle yazmasını gereksiz kılar —
o `?? 0` kalıbı geçersiz girdiyi **sessizce sıfıra** çeviriyordu (ABACUS-SPEC
§0.5 ihlali). `compactMajor` geçersiz girdide `'—'` döner.

- `compactMajor(1500000, { style: 'B/Mn/Mr' }) → "₺1,5Mn"` · `compactMajor(1500000) → "₺1,5M"`
- `compactMajor(1500) → "₺1,5K"` · `compactMajor(999) → "₺999"` (1.000 ANA birim altı kısaltılmaz)
- `compactMajor(-1500000, { style: 'B/Mn/Mr' }) → "-₺1,5Mn"` · `compactMajor(0) → "0"`
- `compactMajor(null) → "—"` · `compactMajor(NaN) → "—"` · `compactMajor(1500, { currency: 'YOK' }) → "—"`

⚠️ Eşik **ana birim** üzerindedir: `compactMajor(1500)` → `"₺1,5K"`, çünkü 1500
lira 1.000 lirayı aşar. Aynı sayı `compact(1500)` ile 15 lira demektir → `"₺15"`.

### `compactNumber(value, opts?): string` — madde 50
PARA OLMAYAN sayıyı kısaltır (adet, ziyaretçi, istek sayısı). Simge ve `TL` yazmaz.
Seçenekler `style`, `digits`, `minScale`; anlamları ve ölçek kuralı `compact` ile aynıdır,
ortak kodu paylaşırlar. Ölçeğin altında sayı tam liraya yuvarlanmaz: `digits` yoksa en çok
2 hane yazılır ve sondaki sıfır atılır, varsa sabit hane.

- `compactNumber(1250000, { style: 'B/Mn/Mr' }) → "1,25Mn"` · `compactNumber(12500, { style: 'B/Mn/Mr' }) → "12,5B"`
- `compactNumber(-1250000, { style: 'B/Mn/Mr' }) → "-1,25Mn"` · `compactNumber(999) → "999"` · `compactNumber(0.5) → "0,5"`
- `compactNumber(null) → "—"` · `compactNumber(1000, { digits: -1 }) → "—"`

### `money` — entegrasyon notları
- **Girdi kuruş, integer.** Float birim kullanan tüketici, `format`'a vermeden önce `×100` + `math.round`; çıktı zaten string.
- `format(null) → "—"` davranışı, boş-string/`|| 0` default'larından farklıdır — taşımada gösterim
  değişebilir (boş yerine "—"). Testle doğrulanmalı.
- `toWords` ve `format` **çakışan `kurus` isimlendirmesine** dikkat (parametre vs opsiyon).
- `parseNumber`/`formatGroupedInput` giriş-kutusu (form input) yardımcılarıdır.

---

## Motor: `currency`

Parametrik kur çevrimi. **Motor hiçbir yerden kur çekmez — kur her zaman parametre.** Tüm
tutarlar kuruş (minor unit) tam sayı. Sonuç `math.round(..., 0)` ile kuruşa yuvarlanır (half-up).

**Bağımlılık:** `math` (mul/div/round).

### `convert(amountMinor: number, rate: number): number | null`
Tekli kur çevrimi: `amountMinor × rate`, kuruşa yuvarlanmış.
**Null durumu:** `rate ≤ 0`, `rate`/`amountMinor` sonsuz/NaN → `null`. `amountMinor === 0` → `0` (null değil).
Örnekler:
- `convert(10000, 34.25) → 342500` (100,00 birim × 34,25)
- `convert(10000, 1) → 10000`
- `convert(333, 34.25) → 11405` (3,33 × 34,25 = 114,0525 → half-up 11405 kuruş)
- `convert(10000, 0) → null` · `convert(10000, -5) → null` · `convert(10000, NaN) → null`
- `convert(0, 34.25) → 0`

### `cross(amountMinor: number, fromRate: number, toRate: number): number | null`
Çapraz çevrim: `amountMinor × fromRate ÷ toRate`, kuruşa yuvarlanmış. (Ör. USD→TRY→EUR.)
**Null durumu:** `fromRate ≤ 0` veya `toRate ≤ 0` veya herhangi biri sonsuz/NaN → `null`. `amountMinor === 0` → `0`.
Örnekler:
- `cross(10000, 34, 37) → 9189` (100 USD × 34 = 3400 TRY ÷ 37 = 9189,18... → 9189 kuruş EUR)
- `cross(3700, 37, 34) → 4026` (half-up)
- `cross(10000, 34, 0) → null` · `cross(10000, 0, 37) → null`

### `currency` — entegrasyon notları
- **Kur enjeksiyonu:** Kur dış kaynaktan (ör. günlük kur tablosu) okunur; motora **parametre** olarak
  verilir (motor DB/API bilmez).
- Girdi/çıktı **kuruş**. Float birim ile çalışan tüketici `×100` giriş / `÷100` çıkış adapter'ı ekler.
- `rate ≤ 0 → null`: ham çarpım (`rate * amount`) veya `|| 0` kullanan kod, geçişte null ele almalı.

---

## Motor: `gold`

Ons/USD ve USD/TRY üzerinden standart saflıklarla gram altın ve ziynet. **Çıktı tamsayı kuruş.**
1 ons = **31.1034768** gram (troy).

**Bağımlılık:** `math` (div/mul/round).

**Export sabitler:**
- `ONS_TO_GRAM = 31.1034768`
- `PURITY: Record<number, number> = { 24: 0.995, 22: 0.916, 21: 0.875, 18: 0.750 }`
- `ZIYNET_GRAM: Record<string, number> = { quarter: 1.754, half: 3.508, full: 7.016 }`

Hesap zinciri: `div(onsUsd, 31.1034768) → mul(purity) → mul(usdTry) → round(×100, 0)` → kuruş.

### `gramGoldPrice(onsUsd: number, usdTry: number, karat: number): number | null`
Gram altın fiyatı (kuruş). `karat` ∈ {24, 22, 21, 18}.
**Null durumu:** `onsUsd ≤ 0`, `usdTry ≤ 0`, herhangi biri NaN/sonsuz, veya `karat` haritada yok → `null`.
Örnekler (ons=2650, usdTry=34.20):
- `gramGoldPrice(2650, 34.20, 24) → 289925` (0.995)
- `gramGoldPrice(2650, 34.20, 22) → 266906` (0.916)
- `gramGoldPrice(2650, 34.20, 21) → 254959` (0.875)
- `gramGoldPrice(2650, 34.20, 18) → 218537` (0.750)
- `gramGoldPrice(2650, 34.20, 19) → null` (geçersiz karat)
- `gramGoldPrice(0, 34.20, 22) → null` · `gramGoldPrice(-2650, ...) → null` · `gramGoldPrice(NaN, ...) → null`

### `ziynetPrice(type: string, onsUsd: number, usdTry: number): number | null`
Ziynet fiyatı (kuruş). `type` ∈ {'quarter', 'half', 'full'}. **Daima 22 ayar (0.916) üzerinden**
hesaplanır: `gram22 × ziynet_gramaj`. (İçeride `gramGoldPrice` çağırmaz, 22K'yı kendi hesaplar.)
**Null durumu:** `onsUsd ≤ 0`, `usdTry ≤ 0`, geçersiz/NaN, veya `type` haritada yok → `null`.
Örnekler (ons=2650, usdTry=34.20):
- `ziynetPrice('quarter', 2650, 34.20) → 468153` (1.754 g)
- `ziynetPrice('half', 2650, 34.20) → 936307` (3.508 g)
- `ziynetPrice('full', 2650, 34.20) → 1872613` (7.016 g)
- `ziynetPrice('bilinmeyen', ...) → null` · `ziynetPrice('quarter', 0, 34.20) → null`

### `gold` — entegrasyon notları
- **Standart saflıklar B-otoritedir** (24K=0.995, 22K=0.916, 21K=0.875, 18K=0.750). Tüketicinin eski
  saflık değerleri farklıysa, taşımada bilinçli düzeltmeler testle tek tek onaylanmalı.
- **Ziynet daima 22K:** İnline `gram × 1.754` çarpımı yapan kod, `ziynetPrice` ile değiştirilebilir
  (aynı mantık + kuruş-çıktı + null-güvenli).
- Çıktı **kuruş**; float birim bekleyen taraf `÷100` adapter ekler.

---

## Motor: `silver`

Ons/USD ve USD/TRY üzerinden milyem saflıklarıyla gram gümüş. **Çıktı tamsayı kuruş.**
1 troy ons = **31.1034768** gram (altınla aynı evrensel troy ons).

**Bağımlılık:** `math` (div/mul/round).

**Export sabitler:**
- `ONS_TO_GRAM = 31.1034768`
- `SILVER_PURITY: Record<number, number> = { 999: 0.999, 925: 0.925, 800: 0.800, 1000: 1.000 }`

### `gramSilverPrice(onsUsd: number, usdTry: number, millesimal = 999): number | null`
Gram gümüş fiyatı (kuruş). `millesimal` ∈ {999, 925, 800, 1000}; varsayılan **999** (külçe saf).
**Null durumu:** `onsUsd ≤ 0`, `usdTry ≤ 0`, NaN/sonsuz, veya `millesimal` haritada yok → `null`.
Örnekler (ons=31, usdTry=34.20):
- `gramSilverPrice(31, 34.20, 999) → 3405` (0.999 külçe)
- `gramSilverPrice(31, 34.20, 925) → 3153` (0.925 sterling)
- `gramSilverPrice(31, 34.20, 800) → 2727` (0.800)
- `gramSilverPrice(31, 34.20, 1000) → 3409` (1.000 teorik saf)
- `gramSilverPrice(31, 34.20) → 3405` (varsayılan 999)
- `gramSilverPrice(31, 34.20, 700) → null` (haritada yok)
- `gramSilverPrice(0, ...) → null` · `gramSilverPrice(31, 0, ...) → null`

### `silver` — entegrasyon notları
- İnline `(ons / ONS_TO_GRAM) × usdTry × saflık × 100` hesabı yapan kod, `gramSilverPrice` ile
  değiştirilebilir (aynı mantık + null-güvenli + milyem parametrik).
- Tek saflık (0.999) kullanan tüketici, core varsayılanı 999 ile eşleşir.
- Çıktı **kuruş**; float birim bekleyen taraf `÷100` adapter ekler.

---

## Motor: `date`

`Intl` bağımsız Türkçe tarih biçimlendirme ve gün aritmetiği. **Girdi ISO string** ("2026-08-15"
veya "2026-08-15T21:30:00Z"), `Date` nesnesi DEĞİL. Ay/gün isimleri sabit dizilerden gelir (locale
bağımsız, deterministik).

**Bağımlılık:** `math` (abs/div/round/sub).

> ⚠️ **`date` SORGULAR, `period` ÜRETİR.** Gün/ay aritmetiği (bir tarihe gün
> ekleme, ay başı/sonu, çeyrek aralığı) bu motorda değil **`period`** motorunda:
> `addDays` · `addMonths` · `startOfMonth` · `endOfMonth` · `quarterOf` ·
> `quarterRange` · `monthsBetween` · `isBetween`.
> Bu ayrım tüketici tarafında görünmüyordu ve `period`'daki fonksiyonlar elle
> yeniden yazılıyordu.

### KABUL EDİLEN GİRDİ BİÇİMLERİ (v2.5.0'da genişletildi)

Motorun ne yediği daha önce belgelenmemişti; tüketiciler biçimi deneyerek
buluyordu. Kabul edilen dilbilgisi şudur:

```
YYYY-MM-DD [ T | boşluk ] HH:MM [ :SS ] [ .kesir ] [ saat dilimi eki ]
YYYY-MM                                                (yalnız monthYear / period)
```

| Parça | Kabul edilen | Örnek |
|---|---|---|
| Tarih | `YYYY-MM-DD` · `YYYY-MM` (kısıtlı) | `2026-07-21` · `2026-09` |
| Ayırıcı | `T` **veya boşluk** | `...21T10:00` · `...21 10:00` |
| Saniye | isteğe bağlı | `10:00` · `10:00:00` |
| Kesirli saniye | `.` + en az bir hane — **ayrıştırılır ve ATILIR** | `.123` · `.123456` |
| Saat dilimi | `Z` · `+HH` · `+HHMM` · `+HH:MM` | `Z` · `+00` · `+0300` · `+03:00` |

**Neden önemli — Supabase / PostgREST:** Postgres `timestamptz` alanları
varsayılan olarak mikrosaniye taşır ve PostgREST bunu JSON'a
`2026-08-31T06:17:08.317236+00:00` biçiminde yazar. v2.4.0 ve öncesi kesirli
saniyeyi REDDEDİYORDU; sonuç sessizdi — ekranda yalnızca `'—'` beliriyor,
kimse fark etmiyordu. v2.5.0 bu biçimi doğrudan kabul eder; tüketicinin
`iso.slice(0, 10)` gibi bir kırpma yapması **gerekmez**.

```ts
date.format('2026-08-31T06:17:08.317236+00:00')  // "31.08.2026"  (v2.4.0: "—")
date.format('2026-07-21 10:00:00+00', 'dayMonth') // "21 Tem."     (v2.4.0: "—")
```

⚠️ **Kesirli saniye atılır, yuvarlanmaz.** Çekirdek dakika çözünürlüğünde
biçimlendirir: `format('2026-07-21T10:59:59.999999+03:00', 'time')` → `"10:59"`.

⚠️ **`YYYY-MM` yalnız iki stilde geçerlidir** — bkz. `format`.

**⚠️ KRİTİK — Europe/Istanbul (v2.0.0'dan itibaren):** Saat dilimi eki TAŞIYAN ISO
değerleri (`...Z`, `...+02:00`) **İstanbul saatine (sabit UTC+3)** çevrilir; bu, saatle
birlikte **tarihi de** ileri/geri alabilir. Saat dilimi eki OLMAYAN değerler
(`2026-08-15`, `2026-08-15T21:30:00`) İstanbul duvar saati kabul edilir ve kaydırılmaz.

> v1.1.0 saat kısmını tümüyle yok sayardı: `format('2026-08-15T21:30:00Z')` → `"15.08.2026"`.
> v2.0.0'da aynı çağrı `"16.08.2026"` döner (İstanbul'da ertesi gün 00:30'dur).
> Bu **kırıcı bir değişikliktir** ve `format`, `dayName`, `relative`, `daysBetween`
> fonksiyonlarının tümünü etkiler.

**⚠️ 2016 öncesi tarihler:** Sabit +3 varsayımı Türkiye'nin 2016 sonrası kalıcı UTC+3
düzenine uygundur. 2016 öncesi yaz saati dönemlerinde bir saat sapma olur; `Intl` yasağı
(§4.2) nedeniyle tarihsel saat dilimi veritabanı çekirdeğe taşınmamıştır.

**⚠️ TAKVİM DOĞRULAMASI (v2.0.0):** Var olmayan günler artık reddedilir.
`2024-02-30` → `'—'` · `2025-02-29` → `'—'` · `2026-04-31` → `'—'`.
Artık yıl kuralı yüzyıl istisnasıyla uygulanır: `2000-02-29` geçerli, `1900-02-29` değil.
v1.1.0 bu tarihleri geçerli sayıyor ve `daysBetween` sessizce kayıyordu.

**Tip:** `DateFormatStyle = 'short' | 'long' | 'dayMonth' | 'monthYear' | 'period' | 'time' | 'dateTime' | 'dayMonthWeekday'`
· `NameForm = 'short' | 'long'`.

### `format(iso: string | null | undefined, style: DateFormatStyle = 'short'): string`
ISO tarihi Türkçe metne çevirir. Geçersiz/null/boş/hatalı → `'—'`.

⚠️ Saat kısmı **yok sayılmaz** — saat dilimi eki taşıyorsa tarihi kaydırabilir
(yukarıdaki Europe/Istanbul uyarısı). v1.1.0'da yok sayılırdı; bu belge satırı
v2.0.0'dan beri yanlıştı ve v2.5.0'da düzeltildi.
Stiller (örnek: `2026-08-15`):
- `short` (varsayılan) → `"15.08.2026"` (GG.AA.YYYY, sıfır-dolgulu)
- `long` → `"15 Ağustos 2026"` (GG Ay YYYY, gün sıfır-dolgusuz: `2026-12-01` → `"1 Aralık 2026"`)
- `dayMonth` → `"15 Ağu."` (GG kısaAy.)
- `monthYear` → `"Ağustos 2026"`
- `period` → `"08/2026"` (AA/YYYY)

**`YYYY-MM` girdisi (v2.5.0):** Aylık gruplama yapan ekranların doğal anahtarı
`YYYY-MM`'dir. `monthYear` ve `period` gün bileşenini zaten kullanmadığı için
bu girdiyi kabul eder:

- `format('2026-09', 'monthYear') → "Eylül 2026"` · `format('2026-09', 'period') → "09/2026"`

Gün GÖSTEREN stiller onu **kabul etmez** ve `'—'` döner — ayın 1'ini uydurmak
sessiz bir hata olurdu:

- `format('2026-09') → "—"` · `format('2026-09', 'long') → "—"` · `format('2026-09', 'dayMonth') → "—"`

Gün aritmetiği de kabul etmez: `daysBetween('2026-09', '2026-10') → null` ·
`dayName('2026-09') → "—"`. Ay üzerinde aritmetik için `period` motorunu kullanın.
Diğer örnekler:
- `format('2026-01-05') → "05.01.2026"` (tek hane sıfır-dolgulu)
- `format('2026-08-15T21:30:00Z') → "16.08.2026"` (İstanbul saatine çevrilir)
- `format(null) → "—"` · `format('') → "—"` · `format('abc') → "—"` · `format('2026-13-45') → "—"`
- `format('2024-02-30') → "—"` (var olmayan takvim günü)

Saat stilleri (v2.0.0):
- `time` → `"00:30"` — saat kısmı yoksa `'—'`
- `dateTime` → `"25.08.2026 00:30"` — saat kısmı yoksa `'—'`
- `dayMonthWeekday` → `"13 Ağustos Per."`

### `weekday(iso: string | null | undefined): number | null` — v2.7.0
Haftanın günü **SAYI** olarak: **0 = Pazar · 1 = Pazartesi · … · 6 = Cumartesi**.
Geçersiz veya var olmayan tarihte **`null`** — `0` DEĞİL, çünkü 0 geçerli bir
gündür (Pazar).

`dayName`'in sayısal ikizidir ve aralarındaki fark bilinçlidir:
**`dayName` bir GÖSTERİM üretir, `weekday` bir KARAR girdisidir.**
İş kuralını görüntü metnine bağlamak (`dayName(iso) === 'Cts'`) kırılgandır:
kısaltma bir gün değişirse kural **sessizce** yanlış çalışır — ne tip hatası
verir ne test kırmızısı.

`weekday('2026-09-05') → 6` (Cumartesi) · `weekday('2026-09-06') → 0` (Pazar)
· `weekday('2024-02-30') → null`.

Saat dilimi çevrimi uygulanır: `weekday('2026-09-01T21:30:00Z') → 3` (İstanbul'da
2 Eylül **Çarşamba**), ama `weekday('2026-09-01') → 2` (Salı — saatsiz değer
kaydırılmaz).

### `isWeekend(iso: string | null | undefined): boolean | null` — v2.7.0
Cumartesi veya Pazar mı. Geçersiz tarihte **`null`** — `false` DEĞİL:
"hayır, hafta sonu değil" ile "karşılaştıramadım" ayrılır (`isBefore`/`isAfter`
ile aynı desen).

`isWeekend('2026-09-05') → true` · `isWeekend('2026-09-07') → false`
· `isWeekend('abc') → null`.

⚠️ **Bu TAKVİM bilgisidir, İŞ GÜNÜ bilgisi DEĞİLDİR.** Resmî tatiller kapsam
dışıdır ve bilinçli olarak öyledir: tatil takvimi ülkeye, yıla ve kuruma göre
değişir; sabit olmadığı için çekirdeğe girmez (AI-RULES §4.1 Kural 2).
İş günü kuralınızı bunun üstüne siz kurarsınız.

### `parse(text: string | null | undefined): string | null`  — GİRİŞ KAPISI
`format`'ın **aynası**: Türkçe biçimli tarih metnini ISO metnine çevirir.

Yalnızca **bilgi kaybetmeyen** stiller geri okunur:
- `short` → `parse('15.08.2026')` → `"2026-08-15"`
- `long` → `parse('15 Ağustos 2026')` → `"2026-08-15"`
- `dateTime` → `parse('25.08.2026 00:30')` → `"2026-08-25T00:30"`

**Bilinçli olarak reddedilenler:** `dayMonth` (`"15 Ağu."` — yıl yok), `monthYear`
(`"Ağustos 2026"` — gün yok), `period` (`"08/2026"`), `time` (`"00:30"` — tarih yok).
Eksik bilgiyi tahmin etmek sessiz hata üretirdi.

**Kapalı hoşgörü listesi:** boşluk · sıfır dolgusuz gün/ay (`"5.1.2026"`) · ISO
girdinin olduğu gibi kabulü (`"2026-08-15"`) · ay adında büyük/küçük harf farkı.

**Reddedilenler:** ABACUS'un üretmediği ayraçlar (`"15/08/2026"`, `"15-08-2026"`)
· iki haneli yıl · tanınmayan ay adı · **var olmayan takvim günü** (`"30.02.2024"` → null).

### `monthName(month: number, form: NameForm = 'long'): string`
Ay numarasından (1-12) Türkçe ay adı. `monthName(8) → "Ağustos"` · `monthName(8,'short') → "Ağu"`
· `monthName(0) → "—"` · `monthName(13) → "—"`.

### `isBefore(isoA, isoB)` · `isAfter(isoA, isoB)` · `isSameDay(isoA, isoB)`
GÜN düzeyinde karşılaştırma; saat kısmı yok sayılır, saat dilimi çevrimi sonrası
gün esas alınır. Aynı gün ne önce ne sonradır.
`isBefore('2026-08-15','2026-08-16') → true` · `isSameDay('2026-08-15T09:00','2026-08-15T23:00') → true`
· `isSameDay('2026-08-15T21:30:00Z','2026-08-16') → true` (İstanbul çevrimi).
**Geçersiz girdide `null`** — `false` değil: "hayır" ile "karşılaştıramadım" ayrılır.

### `daysBetween(isoA: string, isoB: string): number | null`
Gün farkı (`isoB - isoA`), UTC gün bazında. Geçersiz girdide `null`.
Örnek: `daysBetween('2026-08-10', '2026-08-15') → 5` · `daysBetween('2026-08-15', '2026-08-10') → -5`
· `daysBetween('2026-01-01', '2026-12-31') → 364` · `daysBetween('abc', ...) → null`.

### `daysUntil(iso: string, today: string): number | null`
Bugünden hedefe gün farkı (`iso - today`); `daysBetween(today, iso)` sarmalayıcısı. **Bugün parametre.**
Örnek: `daysUntil('2026-08-20', '2026-08-15') → 5` · `daysUntil('2026-08-10', '2026-08-15') → -5`.

### `relative(iso, today, style: RelativeStyle = 'plain'): string`
Türkçe bağıl zaman. **Bugün parametre** (saf/deterministik). Geçersizde `'—'`.
Örnek: `relative('2026-08-15', '2026-08-15') → "bugün"` · `dün` (-1) · `yarın` (+1)
· `relative('2026-08-12', '2026-08-15') → "3 gün önce"` · `relative('2026-08-18', '2026-08-15') → "3 gün sonra"`.

**`style: 'natural'`** yakın geleceği gün adıyla söyler:
2-6 gün → `"Perşembe günü"` · 7-13 gün → `"haftaya Perşembe"` · 14+ → sayıya döner.
⚠️ Yalnız GELECEĞİ zenginleştirir; geçmiş sayısal kalır — "geçen Perşembe" hem üç
gün öncesini hem iki hafta öncesini anlatabildiği için belirsizdir, çekirdek
tahmin etmez (bilinçli kapsam sınırı).

### `relativeTime(fromMs, nowMs, opts?: { style?: RelativeTimeStyle }): string` — v3.2.0
Dakika/saat çözünürlüklü bağıl süre. Girdi **epoch ms** (güvenli tam sayı); `nowMs` zorunlu.
Aşağı yuvarlar. Güvenli tam sayı olmayan girdide `'—'`; `0` ve negatif damga geçerlidir.

| Fark | `'long'` (varsayılan) | `'short'` |
|---|---|---|
| < 1 dk (iki yön) | `az önce` | `az önce` |
| 1–59 dk | `5 dakika önce` / `sonra` | `5 dk önce` / `sonra` |
| 1–23 sa | `3 saat önce` / `sonra` | `3 sa önce` / `sonra` |
| ≥ 24 sa | `relative(İstanbul günü)`: `dün` · `3 gün önce` | aynı |

⚠️ 24 saat eşiğinde takvim gününe geçildiği için `23 saat önce`'den sonra `dün` atlanıp
`2 gün önce` gelebilir (şimdi 01:00, kaynak iki gün önce 19:00). Bilinçli: `relative` ile
asla çelişmez. Ay/yıl birimi yoktur (`92 gün önce`). Karar: `GERI-BILDIRIM-KAYDI.md` madde 32.

### `dayName(iso: string, form: NameForm = 'short'): string`
Türkçe gün adı, **İstanbul gününe göre**. Varsayılan kısa (Paz/Pzt/...),
`form: 'long'` ile uzun (Pazar/Pazartesi/...). Geçersizde `'—'`.
Örnek: `dayName('2026-08-15') → "Cts"` · `dayName('2026-08-15','long') → "Cumartesi"`
· `dayName('2026-08-17') → "Pzt"` · `dayName('invalid') → "—"`.

### `date` — entegrasyon notları
- **⚠️ TZ tuzağı (en kritik):** Core UTC yorumlar; yerel-TZ tabanlı tarih kodu bu motora geçince
  **gün kayması** üretebilir. Taşıma testle dikkatli yönetilmeli; gece yarısı sınır case'leri test edilmeli.
- **Girdi ISO string:** `Date` nesnesi geçiren kod önce ISO'ya çevirmeli (`.toISOString()`).
  `date.format(new Date())` **yanlıştır** — `Date` değil ISO string beklenir; `'—'` döner.
- `daysUntil`/`relative` **bugünü parametre** alır — çağıran `today`'i açıkça vermeli (saf motor `new Date()` çağırmaz).
- Geçersizde `'—'`: boş-string/null default'larından farklı, gösterim değişebilir.

---

## Motor: `text`

Türkçe metin işleme: harf dönüşümü (İ/ı güvenli), normalizasyon (telefon/e-posta/web/ad/firma),
sayı→yazı ve Türkçe ek çekimi. En kapsamlı motor.

**Motor-içi bağımlılıklar (v2.0.0'dan itibaren DÖNGÜSÜZ):**
- `text` → `math` (div/floor/mod — numberToWords için)
- `text` → `internal/money-format` (`formatMoney` — suffix 'money' türü için)
- `text` → `internal/patterns` (`isEmailShaped` — email normalizasyonu SSOT için)
- `text` → `internal/tr-case` (Türkçe harf haritaları; `collate` ile paylaşılır)
- Tek yön: `money` → `text` (`numberToWords`), `validate` → `text` (`upper`), `mask` → `text`.

> **Değişiklik notu (v2.0.0):** v1.1.0'da `text` ↔ `money` ve `text` ↔ `validate`
> karşılıklı bağımlıydı. Ortak parçalar `internal/` altındaki yaprak modüllere
> taşınarak grafik döngüsüz hâle getirildi. Genel API değişmedi: `money.format`
> ve `validate.email` aynı adla, aynı davranışla çalışmaya devam eder.
> `internal/` dışa açık API **değildir**, barrel üzerinden export edilmez.

**Normalizasyon dönüş tipi:** `NormalizeResult { stored, display, raw, valid }`.
`phone` bundan türeyen `PhoneResult { ..., kind }`, `plate` ise `PlateResult { ..., newRegistration }` döner (aşağıya bakınız).
`stored` = kanonik/DB formu, `display` = gösterim formu, `raw` = ham girdi, `valid` = geçerli mi.
Geçersizde `stored`/`display` boş, `valid: false`, `raw` korunur.

### Harf dönüşümü

**`toAsciiLower(str): string`** — ASCII küçültme (I→i, Türkçe ı değil). E-posta/web için.
**`toTrLower(str): string`** ve takma adı **`lower`** — Türkçe küçültme (İ→i, I→ı harita).
Örnek: `lower('İSTANBUL') → "istanbul"` · `lower('IŞIK') → "ışık"`.
**`upper(str): string`** — Türkçe büyütme (i→İ, ı→I). Örnek: `upper('iğne') → "İĞNE"` · `upper('ışık') → "IŞIK"`.

**`toAsciiUpper(str): string`** — v3.3.0. ASCII büyütme (a-z), `toAsciiLower` ikizi. Türkçe harfe dokunmaz.
⚠️ Şasi/motor numarası, ürün kodu, barkod gibi KOD alanlarında `upper` kodu bozar:
`upper('irmaksasi') → "İRMAKSASİ"`, oysa doğrusu `toAsciiUpper('irmaksasi') → "IRMAKSASI"`.

**`digits(raw, maxLength?): string`** — v3.3.0. Giriş kutusunda canlı süzme: yalnız rakam bırakır,
`maxLength` verilirse keser. Örnek: `digits('2o0a7') → "207"` · `digits('20267', 4) → "2026"`.
Eksi/virgül/nokta da silinir; para kutusu için `money.formatGroupedInput` + `money.parseNumber`.
Geçersiz `maxLength` (negatif, ondalıklı, güvenli tam sayı dışı) → `'—'`. Karar: madde 33.
**`title(str): string`** — Başlık biçimi + istisna sözlüğü. Bağlaçlar (ve/ile/veya...) küçük
(ama ilk kelimeyse büyük), kısaltmalar (A.Ş., T.C.) korunur. Örnek: `title('ahmet yılmaz') → "Ahmet Yılmaz"`
· `title('iSTANBUL') → "İstanbul"` · `title('abc san ve tic') → "Abc San ve Tic"` · `title('ve abc') → "Ve Abc"`
· `title('tyc grup') → "Tyc Grup"` (v5.0.0: `TYC` korunan listeden çıktı).

### `searchKey(value: string | null | undefined): string`  — ARAMA ANAHTARI
Metni aramada karşılaştırılabilir bir anahtara çevirir. `lower` Türkçe-doğrudur
ama arama için katıdır: `lower('Ismail')` = "ısmail", `lower('İsmail')` = "ismail"
— ikisi eşleşmez. `searchKey` her ikisini de `"ismail"` yapar.

Türkçe harfleri ASCII'ye katlar (ç→c · ğ→g · ı/i/I/İ→i · ö→o · ş→s · ü→u ·
â→a · î→i · û→u), ASCII küçültür, baştaki/sondaki boşluğu atar, iç boşlukları
teke indirir.

Örnek: `searchKey('Çağrı Öztürk') → "cagri ozturk"` · `searchKey('İSMAİL') → "ismail"`
· `searchKey('  Ali   Veli  ') → "ali veli"` · `searchKey(null) → ""`.

⚠️ **Kapsam sınırı (bilinçli):** noktalama ve boşluklar SİLİNMEZ. Daha agresif
temizlik uygulamanın kararıdır: `searchKey(x).replace(/[^a-z0-9]/g, '')`.

⚠️ **`collate.key` ile karıştırmayın:** bu ARAMA anahtarıdır (ç ile c aynı sayılır);
`collate.key` SIRALAMA anahtarıdır (ç ile c ayrı harftir).

### `join(items: string[]): string`
Türkçe liste bağlama ("A, B ve C"). Boş elemanlar elenir. Örnek: `join(['Ali','Veli']) → "Ali ve Veli"`
· `join(['Ali','Veli','Can']) → "Ali, Veli ve Can"` · `join(['Ali','','Can']) → "Ali ve Can"` · `join([]) → ""`.

### Normalizasyon (hepsi `NormalizeResult` döner)

**`phone(raw): NormalizeResult`** — TR cep normalizasyonu. 4 giriş formatı kabul: `05...` (11h),
`5...` (10h), `+90...`/`90...` (12h). `stored` = `+90` + 10 hane, `display` = `+90 (5XX) XXX XX XX`.
Örnek: `phone('05321234567').stored → "+905321234567"`, `.display → "+90 (532) 123 45 67"`, `.valid → true`.
Geçersiz (`phone('123')`): boş stored/display, `valid: false`.

**`plate(raw): PlateResult`** — Türkiye tescil plakası normalizasyonu (v2.8.0).
`PlateResult` = `NormalizeResult` + **`newRegistration: boolean`** (v4.4.0). Eski adı `yeniKayit`
v5.0.0'da silindi (TB-013 adım 2); geçiş: [MIGRATION-v5.md](MIGRATION-v5.md).
`stored` boşluksuz (`34ABC23` — veritabanı, eşsizlik, arama), `display` gruplu (`34 ABC 23` — kullanıcı).

| Girdi | `display` | `stored` | `valid` | `newRegistration` |
|---|---|---|---|---|
| `54apy281` | `54 APY 281` | `54APY281` | ✔ | `false` |
| `34.ABD.344` | `34 ABD 344` | `34ABD344` | ✔ | `false` |
| `34-acb-23` | `34 ACB 23` | `34ACB23` | ✔ | `false` |
| `34CD3455` | `34 CD 3455` | `34CD3455` | ✔ | `false` |
| `6abc12` | `06 ABC 12` | `06ABC12` | ✔ | `false` |
| `34abı12` · `34 ABİ 12` | `34 ABI 12` | `34ABI12` | ✔ | `false` |
| `34yk` | `34 YK` | `34YK` | ✔ | **`true`** |
| `34 YK 123` | `34 YK 123` | `34YK123` | ✔ | `false` |
| `82 AB 123` | — | — | ✘ | `false` |
| `34 ABÇ 12` · `34 AQ 123` | — | — | ✘ | `false` |
| `TR 34 ABC 23` · `34/ABC/23` | — | — | ✘ | `false` |

**Kurallar:**
- **İl kodu 01–81**, katı. Tek haneli yazılabilir (`6` → `06`). 82, 00, üç haneli reddedilir.
- **Harf grubu 1–3 harf**, yalnız 23 harften: `A B C D E F G H I J K L M N O P R S T U V Y Z`.
  **Ç Ğ Ö Ş Ü ve Q W X reddedilir.**
- **Rakam grubu 2–5 hane — bilinçli olarak GEVŞEK** (aşağıya bakın).
- **Ayraçlar:** yalnız boşluk, nokta, tire — kapalı liste; başka karakter girdiyi geçersiz kılar.
  `TR` öneki kabul edilmez.
- **Küçük harf:** büyütülür. Türkçe klavyenin I harfleri — `i`, `ı` ve `İ` — **ASCII `I`** olur.

⚠️ **HARF/RAKAM GRUPLARI YÖNETMELİKTE YAZILI DEĞİLDİR.** Karayolları Trafik
Yönetmeliği Madde 55 (Harf ve Rakam Grupları) **4/11/2025 tarihli ve 33067 sayılı
Resmî Gazete ile yürürlükten kaldırıldı.** Güncel dayanak — Araçların Satış, Devir ve
Tescil Hizmetlerinin Yürütülmesi Hakkında Yönetmelik, Madde 34 — yalnızca şunu der:
"Tescil plakalarında il kodu ile birlikte kullanılacak harf ve rakam grupları, Türkiye
Noterler Birliğinin uygun görüşü ile İçişleri Bakanlığınca belirlenir."
Gruplar listelenmez. Bu yüzden kurallar **fiilî uygulamadan** derlenmiştir ve rakam
grubu gevşek tutulmuştur: Bakanlık yeni bir kombinasyon açarsa gerçek plakalar
reddedilmemelidir. **Bedeli:** fiilen görülmeyen `34 A 12` veya `34 ABC 12345` gibi
biçimler de geçerli sayılır.

⚠️ **Türkçe büyük harf fonksiyonunu kullanmayın.** `text.upper('34abi12')` → `"34ABİ12"`
üretir ve `İ` plakada yoktur. `plate` bu çevrimi kendi içinde ASCII olarak yapar.
Büyük `İ` de `I`'ya çevrilir: Türkçe klavyede Caps Lock açıkken `i` tuşu `İ` yazar ve
kullanıcı `I` kastetmiştir. `34abi12`, `34abı12` ve `34 ABİ 12` aynı `stored` değerini
verir (`34ABI12`). Diğer Türkçe harfler (Ç Ğ Ö Ş Ü) **çevrilmez, reddedilir**: plakada
karşılıkları yoktur ve `C`/`G`/`O`/`S`/`U`'ya indirmek başka bir plakayı gösterir.

⚠️ **YENİ KAYIT (YK) resmî bir plaka DEĞİLDİR.** Sigorta sektöründe, tescili henüz
yapılmamış sıfır araçlara kasko/trafik poliçesi kesilirken yazılan, yazılı olmayan bir
teamüldür: il kodu + `YK`, **arkasında rakam yoktur** (`54 YK`, `67 YK`). Çekirdek
sahibinin kararıyla her zaman kabul edilir ve `newRegistration: true` ile işaretlenir.
Plakası çıkmış araçla karışmasın diye kararı metinden değil **bu bayraktan** verin —
`display.endsWith('YK')` gibi görüntü metnine bağlı kurallar yazmayın.
`34 YK 123` sıradan bir plakadır (`newRegistration: false`).
Karar gerekçesi: [`GERI-BILDIRIM-KAYDI.md`](GERI-BILDIRIM-KAYDI.md).

> **Plaka türü (resmî, diplomatik, yabancı, geçici) sınıflandırılmaz.** Özel seriler
> (ör. diplomatik `CD`) standart biçimlerin içine düştüğü için geçerli sayılır, ama
> tür döndürülmez: plaka metni türü tek başına belirleyemez (ayrım plakanın renginde ve
> belgesindedir) ve dayanağı olan eski yönetmelik maddeleri kaldırılmıştır.

**`whatsapp(raw): string`** — wa.me linki. Örnek: `whatsapp('05321234567') → "https://wa.me/905321234567"` · geçersizde `""`.

**`email(raw): NormalizeResult`** — `toAsciiLower` + trim + `validate.email` doğrulaması (SSOT).
Örnek: `email('  Info@X.CoM ').stored → "info@x.com"`, `.valid → true` · `email('abc').valid → false`.

**`website(raw): NormalizeResult`** — çıplak host (https://, www., sondaki / temizlenir).
Örnek: `website('https://www.example.com/').stored → "example.com"`.
**`websiteUrl(raw): string`** — `https://` + host. Örnek: `websiteUrl('example.com') → "https://example.com"` · geçersizde `""`.

**`name(raw): NormalizeResult`** — boşluk temizleme + `title` casing. Örnek: `name('  MEHMET   ali  ÖZ ').stored → "Mehmet Ali Öz"`
· `name('ışık deniz').stored → "Işık Deniz"` · `name('').valid → false`.

**`company(raw): NormalizeResult`** — firma unvanı; **tam unvanı saklar** (v5.0.0), kelimeyi kısaltmaz.
Boşluğu, harf düzenini ve şirket ekinin yazımını düzeltir (`A.Ş.`, `Ltd. Şti.`); `display` her zaman
`stored` ile aynıdır. Yazılmış kısaltma (`SAN.`, `TİC.`) korunur ama açılmaz; bitişik yazım parçalanır
(`SAN.VE TİC.LTD.ŞTİ` → `San. ve Tic. Ltd. Şti.`); ASCII yazım tanınır (`A.S` → `A.Ş.`, `LTD STI` → `Ltd. Şti.`,
`SANAYI`/`TICARET`). `Sanayi`/`Ticaret` yalnız unvan sonundaki ek dizisinde ele alınır. `T.C.` ve ünlüsüz
büyük harf dizisi (`THY`, `PTT`) korunur; ünlü içeren (`ABC`) kelime sayılır → `Abc` (çekirdek tahmin etmez, madde 44C).
Kısa gösterim çağıranın işidir: `abbreviationSteps(stored).pop()`.
Örnek: `company('abc sanayi ve ticaret limited şirketi').stored → "Abc Sanayi ve Ticaret Limited Şirketi"`
· `company('xyz inşaat anonim şirketi').stored → "Xyz İnşaat Anonim Şirketi"` · `company('tyc grup pazarlama').stored → "Tyc Grup Pazarlama"`
· `company('ÖRNEK AMBALAJ SAN.VE TİC.LTD.ŞTİ').stored → "Örnek Ambalaj San. ve Tic. Ltd. Şti."`
· `abbreviationSteps('Abc Sanayi ve Ticaret Limited Şirketi').pop() → "Abc San. ve Tic. Ltd. Şti."`.

### `numberToWords(n: number, opts?: { spaced?: boolean }): string`
Sayı → Türkçe yazı. "Bir düşme" kuralı: 100→Yüz, 1000→Bin, ama 1.000.000→BirMilyon.
Örnek: `numberToWords(0) → "Sıfır"` · `numberToWords(345) → "ÜçYüzKırkBeş"` · `numberToWords(1000) → "Bin"`
· `numberToWords(2000) → "İkiBin"` · `numberToWords(1000000) → "BirMilyon"` · `numberToWords(1001) → "BinBir"`
· `numberToWords(100100) → "YüzBinYüz"` · `numberToWords(3345334, { spaced: true }) → "Üç Milyon Üç Yüz Kırk Beş Bin Üç Yüz Otuz Dört"`.

### `suffix(value: number, kind: SuffixKind, arg: SuffixArg): string`
Türkçe ek çekimi. Ekler değerin **okunuşunun son sesine** göre (ünlü uyumu + sert ünsüz).
Kesme işareti (`'`) daima eklenir.
- `SuffixKind = 'number' | 'money' | 'percent' | 'year'` — money → `₺` formatı + "lira" okunuşu; percent → `%` öneki.
- `SuffixArg` = ya string hâl (`'loc'|'dat'|'abl'|'acc'|'gen'`) ya da `{ hal?, iyelik? }`.
- `SuffixCase`: loc (bulunma -de), dat (yönelme -e), abl (çıkma -den), acc (belirtme -i), gen (tamlama -in).
- `Iyelik`: benim/senin/onun/bizim/sizin/onların. onun/onların'da pronominal-n araya girer.

**Hâl örnekleri:**
- loc: `suffix(2026,'year','loc') → "2026'da"` · `suffix(2025,'year','loc') → "2025'te"` · `suffix(40,'number','loc') → "40'ta"` · `suffix(3,'number','loc') → "3'te"`
- abl: `suffix(2026,'year','abl') → "2026'dan"` · `suffix(5,'number','abl') → "5'ten"`
- dat: `suffix(2,'number','dat') → "2'ye"` · `suffix(40,'number','dat') → "40'a"` · `suffix(3,'number','dat') → "3'e"`
- acc: `suffix(3,'number','acc') → "3'ü"` · `suffix(2,'number','acc') → "2'yi"` · `suffix(40,'number','acc') → "40'ı"`
- gen: `suffix(3,'number','gen') → "3'ün"` · `suffix(2,'number','gen') → "2'nin"` · `suffix(2026,'year','gen') → "2026'nın"`

**kind örnekleri:** `suffix(150000,'money','loc') → "₺1.500'da"` · `suffix(2,'percent','dat') → "%2'ye"`.

**Negatif ve ondalıklı sayılar (v3.0.0 — kırıcı düzeltme):** Ek, sayının **okunuşunun son
kelimesine** göre seçilir (TDK: `7,65'lik`). Negatif sayı "eksi iki" okunur → son kelime
"iki"; ondalıklı sayı "iki tam onda beş" okunur → son kelime kesir kısmının sayısı.
Ondalık ayraç virgüldür; yüzde işaretinin konumu `money.percent` varsayılanıyla aynıdır.

- `suffix(-2,'number','dat') → "-2'ye"` · `suffix(-4,'percent','loc') → "-%4'te"`
- `suffix(2.5,'number','dat') → "2,5'e"` · `suffix(7.65,'number','loc') → "7,65'te"`
- `suffix(2.5,'percent','dat') → "%2,5'e"` · `suffix(-4.3,'percent','loc') → "-%4,3'te"`

> v2.x bu değerlerde yanlış ek ve İngilizce ondalık üretiyordu: `suffix(-2,'percent','dat')`
> → `"%-2'e"`, `suffix(2.5,'percent','dat')` → `"%2.5'e"`. Sebep: okunuş `numberToWords` ile
> üretiliyor ve o fonksiyon negatif/ondalıklı sayıda boş dönüyordu. Tam ve pozitif
> sayıların çıktısı değişmedi.

**İyelik (yalın):** `suffix(3,'number',{iyelik:'benim'}) → "3'üm"` · `suffix(2,'number',{iyelik:'onun'}) → "2'si"`
· `suffix(40,'number',{iyelik:'bizim'}) → "40'ımız"` · `suffix(40,'number',{iyelik:'onların'}) → "40'ları"`.

**İyelik + hâl (pronominal-n):** `suffix(3,'number',{iyelik:'onun',hal:'dat'}) → "3'üne"`
· `suffix(3,'number',{iyelik:'onun',hal:'loc'}) → "3'ünde"` · `suffix(40,'number',{iyelik:'benim',hal:'loc'}) → "40'ımda"`
· `suffix(40,'number',{iyelik:'onların',hal:'dat'}) → "40'larına"` · `suffix(150000,'money',{iyelik:'onun',hal:'dat'}) → "₺1.500'sına"`.

### Fonetik yardımcılar (dahili amaçlı, nadiren doğrudan kullanılır)
`lastVowel(word) → string|null` (son ünlü), `isBackVowel(v) → boolean` (kalın: a/ı/o/u),
`isRoundedVowel(v) → boolean` (yuvarlak: o/ö/u/ü), `endsWithHardConsonant(word) → boolean` (f/s/t/k/ç/ş/h/p),
`endsWithVowel(word) → boolean`. `suffix`'in ünlü uyumu altyapısı.

### `text` — entegrasyon notları
- **Karşılıklı bağımlılık `text↔money`:** İkisini ayrı ayrı taşımak zor; birlikte planlanmalı.
- **`stored` vs `display` ayrımı:** DB'ye ne yazıldığı ve ekrana ne basıldığı normalizasyon taşınırken
  doğru eşlenmeli (DB'ye `stored`, UI'a `display`).
- **`upper`/`lower` harf farkı:** Ham `toUpperCase`/`toLowerCase` kullanan kod (İ/ı hataları) bu motora
  geçince Türkçe harf davranışı **değişir** (düzelir) — testle yakalanmalı.
- Ayrı bir doğrulama katmanı (checksum + normalize) varsa, `text.name`/`text.phone` + `validate` üçlüsü
  bunların yerini alabilir.

---

## Motor: `validate`

Türkiye resmi checksum doğrulamaları + e-posta. Hepsi **boolean** döner (geçersizde `false`).

**Bağımlılık:** `text` (`upper` — iban normalizasyonu için).

### `vkn(s: string): boolean`
Vergi Kimlik No (10 hane) resmi checksum. Örnek: `vkn('1111111114') → true` · `vkn('1111111115') → false`
· `vkn('123') → false` · `vkn('') → false`.

### `tckn(s: string): boolean`
T.C. Kimlik No (11 hane) resmi checksum. İlk hane 0 olamaz; tüm haneleri aynı olanlar geçersiz.
Örnek: `tckn('10000000078') → true` · `tckn('11111111111') → false` (hepsi aynı) · `tckn('01000000078') → false` (ilk 0)
· `tckn('1000000007') → false` (eksik hane).

### `ikn(s: string): boolean`
İhale Kayıt No, biçim `YYYY/N...` (4 hane yıl / 5-7 hane numara). Örnek: `ikn('2026/1298071') → true`
· `ikn('2026-1298071') → false` (yanlış ayraç) · `ikn('26/12') → false`.

### `iban(s: string): boolean`
TR IBAN mod-97. Boşluk temizlenir, `text.upper` ile büyütülür. TR + 24 rakam = 26 karakter.
Örnek: `iban('TR40 0006 2000 0000 0000 0000 01') → true` · `iban('TR400006200000000000000001') → true`
· `iban('DE400006200000000000000001') → false` (TR değil) · `iban('TR12345') → false`.

### `email(s: string): boolean`
E-posta format (user@domain.tld). Örnek: `email('a@b.com') → true` · `email('abc') → false` · `email('a@b') → false`.

### `validate` — entegrasyon notları
- vkn/tckn/iban checksum'ları resmi TR standardıdır (B-otorite). Ham regex/checksum kullanan kod
  bu motora taşınabilir; davranış farkı testle yakalanmalı.
- `text.email` bu motorun `email`'ini SSOT olarak kullanır — ikisi tutarlı.

---

## Motor: `mask`

PII gizleme (gösterim amaçlı). **Saklanan gerçek veriyi mutasyona uğratmaz** — sadece maskeli string üretir.
Geçersizde `'—'` (em-dash).

**Bağımlılık:** `text` (`phone`/`upper`).

### `money(): string`
Sabit `"****"` döner (tutar gizleme). Parametresiz. Örnek: `money() → "****"`.

### `vkn(s: string): string`
VKN maskeleme: ilk 3 + `****` + son 3. Boşluk temizlenir. Örnek: `vkn('1234567890') → "123****890"`
· `vkn(' 123 456 7890 ') → "123****890"` · `vkn('12') → "—"` · `vkn('') → "—"`.

### `iban(s: string): string`
TR IBAN maskeleme: son 2 hane açık. Örnek: `iban('TR400006200000000000000001') → "TR** **** **** **** **** **01"`
· `iban('tr40 0006 2000 0000 0000 0000 01') → "TR** **** **** **** **** **01"` (normalize) · `iban('DE...') → "—"`.

### `phone(s: string): string`
TR cep maskeleme: +90, ilk 5, son 2 açık. `text.phone` ile normalize. Örnek: `phone('+905321234567') → "+90 5** *** ** 67"`
· `phone('05321234567') → "+90 5** *** ** 67"` · `phone('123') → "—"` · `phone('02123456789') → "—"` (cep değil).

### `mask` — entegrasyon notları
- **Gösterim-only:** DB'ye maskeli değer YAZILMAZ; gerçek veri (`stored`) korunur, `mask.*` sadece ekran.
- PII gösteren kod (telefon/IBAN) bu motora taşınabilir; ham veri korunur.

---

## Motor: `tradingMath`

BIST/VİOP ticari işlem matematiği: yön geçerliliği, risk/ödül, portföy oranları, fırsat eşiği, pozisyon.
3 alt-modül (`engine-math`, `opportunity`, `position`), tek namespace altında.
**Parasal değerler kuruş integer.**

**Bağımlılık:** `math`, `currency`.

**Kapsam:** Bu motor BIST/trading işlemleri içindir; finansal işlem/portföy uygulamaları için tasarlanmıştır.

### `validateTradeDirections(priceMinor, stopMinor, tpMinor, isLong: boolean): DirectionValidity`
Yön geçerliliği. Long: stop < price, tp > price. Short: stop > price, tp < price. Fiyat/stop/tp ≤ 0 → ilgili bayrak false.
Dönüş: `{ stopValid, tpValid }`. Örnek (long): `validateTradeDirections(10000, 9500, 11000, true) → { stopValid: true, tpValid: true }`.

### `computeRiskReward(priceMinor, stopMinor, tpMinor, qty, multiplier, isLong, stopValid, tpValid, rate: number | null): RiskRewardResult`
Olası kayıp/kazanç (native + TRY kuruş) ve R:R oranı. `rate === null` → TRY alanları `null` (sessiz 0 yok).
Dönüş: `{ potentialLossNative, potentialProfitNative, potentialLossTRY, potentialProfitTRY, rr }`.
Örnek (long, rate=1): `computeRiskReward(10000, 9500, 11000, 10, 1, true, true, true, 1)` →
`{ potentialLossNative: 5000, potentialProfitNative: 10000, potentialLossTRY: 5000, potentialProfitTRY: 10000, rr: 2 }`.
rate=34 → TRY alanları 170000/340000. rate=null → TRY alanları null. tpValid=false → profit 0, rr null.

### `computePortfolioRatios(volumeTRY, volumeNative, potentialLossTRY, potentialLossNative, totalKasaTRY, subKasaNative): PortfolioRatios`
Portföy yoğunlaşma + risk yüzdeleri. Pay/payda null veya payda ≤ 0 → ilgili oran `null`; pay 0 → geçerli `0%`.
Dönüş: `{ exposurePctTotal, exposurePctSub, riskPctTotal, riskPctSub }`.
Örnek: `computePortfolioRatios(100_000_000, 100_000_000, 5_000_000, 5_000_000, 1_000_000_000, 500_000_000)` →
`{ exposurePctTotal: 10, exposurePctSub: 20, riskPctTotal: 0.5, riskPctSub: 1 }`. `totalKasaTRY = null` → total oranları null.

### `calculateThresholdDays(targetReturnRatio: number, annualRate: number): number | null`
Fırsat maliyeti eşik günü (bileşik faiz). `(1 + annualRate/100)^(1/365) - 1` günlük oran; hedefe kaç gün.
`≤ 0`/geçersiz girdi → `null`; sonuç en az 1. Örnek: `calculateThresholdDays(0.10, 35) → 116` · `calculateThresholdDays(0.01, 35) → 12`
· `calculateThresholdDays(0, 35) → null`.

### `volumeFromQty(qty, priceMinor, multiplier): number`
Hacim = qty × fiyat × çarpan (kuruş). Geçersiz (≤0) → 0. Örnek: `volumeFromQty(100, 14550, 1) → 1455000`
· `volumeFromQty(10, 10000, 100) → 10000000` (VİOP).

### `qtyFromVolume(volumeMinor, priceMinor, multiplier, fractional: boolean): number`
Hacimden miktar. `fractional=false` → floor (tam sayı), `true` → ondalık. Geçersiz/payda≤0 → 0 (sentinel).
Örnek: `qtyFromVolume(1_455_000, 14550, 1, false) → 100` · `qtyFromVolume(1_500_000, 14550, 1, false) → 103` (floor)
· `qtyFromVolume(1_500_000, 14550, 1, true) → 103.0927...`.

### `leverage(volumeNativeMinor, capitalUsedNativeMinor): number | null`
Kaldıraç = hacim ÷ teminat. Teminat ≤ 0 → `null` (sessiz 1 yok). Örnek: `leverage(10_000_000, 2_000_000) → 5`
· `leverage(10_000_000, 0) → null`.

### `tradingMath` — entegrasyon notları
- Parasal girdiler kuruş integer; float birim kullanan taraf `×100`/`÷100` adapter ekler.
- BIST-Radar, portföy/pozisyon yönetimi gibi trading projeleri için tasarlanmıştır.

---

## Motor: `unit` (v2.0.0'da eklendi)

Birim çevrimi. Saf, I/O'suz; tüm aritmetik `math` üzerinden. Çevrim, birimin kendi
kategorisindeki **taban birime** oranı üzerinden yapılır.

**Bağımlılık:** `math` (mul/div/round) + `internal/constants` (ONS_TO_GRAM).

**Kategoriler ve taban birimler**

| Kategori | Taban | Birimler |
|---|---|---|
| `length` | metre | `mm` (0.001) · `cm` (0.01) · `m` (1) · `km` (1000) |
| `mass` | gram | `g` (1) · `kg` (1000) · `ton` (1e6) · `ons` (31.1034768, troy) |
| `area` | metrekare | `m2` (1) · `dönüm` (1000) · `dekar` (1000) · `hektar` (10000) · `km2` (1e6) |
| `volume` | mililitre | `mm3` (0.001) · `ml` (1) · `cm3` (1) · `l` (1000) · `dm3` (1000) · `m3` (1e6) |
| `data` | bayt | `B` (1) · `KB` (1024) · `MB` (1024²) · `GB` (1024³) · `TB` (1024⁴) |

**⚠️ Kapsam sınırları (bilinçli kararlar):**
- `dönüm` = `dekar` = **1000 m²** (metrik / Tapu-Kadastro standardı). Tarihî
  "eski dönüm" (919,3 m²) **kapsam dışıdır**; gerekirse ayrı bir birim adıyla eklenir.
- Hacim birimleri **metrik SI**'dır (madde 47). İngiliz/ABD birimleri
  (gallon, fl oz) ve `cl` **kapsam dışıdır**. Hacim kütleye çevrilmez
  (`convert(1,'l','kg') → null`): yoğunluk ürüne bağlıdır, çekirdek varsaymaz.
- Veri birimleri **ikili tabandadır** (1 KB = 1024 B). Ondalık taban (1 kB = 1000 B)
  kapsam dışıdır; gerekirse ayrı birim adlarıyla eklenir.

### `convert(value: number, from: Unit, to: Unit): number | null`
Aynı kategorideki birimler arasında çevirir. **Kategori uyuşmazlığında, tanınmayan
birimde ve geçersiz sayıda `null`** (sessiz 0 yok).
Örnekler: `convert(1,'km','m') → 1000` · `convert(5000,'m2','dönüm') → 5`
· `convert(1,'ons','g') → 31.1034768` · `convert(5242880,'B','MB') → 5`
· `convert(750,'ml','l') → 0.75` · `convert(1,'m3','l') → 1000`
· `convert(1,'kg','m') → null` · `convert(NaN,'m','km') → null`.
**Not:** `0` ve negatif değerler geçerlidir (gerçek değerdir, hata değil):
`convert(-2,'km','m') → -2000`.

### `categoryOf(u: Unit): UnitCategory | null`
Birimin kategorisini döner; tanınmayan birimde `null`.

### `dataSize(bytes: number | null | undefined, opts?): string`
Bayt değerini okunur metne çevirir. Ölçeği kendisi seçer, ondalık ayraç Türkçe
virgüldür, gereksiz `,0` kuyruğu atılır. `opts.digits` varsayılan 1.
**Negatif / geçersiz / null girdide `'—'`** (biçimlendirme sözleşmesi).
Örnek: `dataSize(5242880) → "5 MB"` · `dataSize(1536) → "1,5 KB"`
· `dataSize(512) → "512 B"` · `dataSize(0) → "0 B"` · `dataSize(-1) → "—"`.
**`opts.digits` (v3.0.0):** 0–20 arası tam sayı olmalıdır; aksi hâlde `'—'` (v2.x hata
fırlatıyordu). `dataSize(5242880, { digits: 1.5 }) → "—"`.

### `ONS_TO_GRAM`
`31.1034768`. `gold.ONS_TO_GRAM` ve `silver.ONS_TO_GRAM` ile **aynı** tek kaynaktan
(`internal/constants`) gelir; üçü her zaman eşittir (test ile çivilenmiştir).

---

## `text.phone` — BTK sınıflandırması (v2.0.0'da genişledi)

`phone(raw)` artık `PhoneResult` döner: `NormalizeResult` + `kind`.

**BTK Milli Numaralandırma Planı, ilk hane** (kaynak: https://www.btk.gov.tr/cografi-numaralar):

| İlk hane | Anlam | `kind` |
|---|---|---|
| 1 | kısa numara | — (geçersiz) |
| 2, 3, 4 | coğrafi numara / sabit hat | `'landline'` |
| 5 | mobil | `'mobile'` |
| 8, 9 | coğrafi olmayan (850, 800) | `'special'` |
| 0, 6, 7 | tahsissiz | — (geçersiz) |

Kabul edilen girdi biçimleri: 10 hane · 11 hane `0` önekli · 12 hane `90` önekli. Ek olarak 7 haneli `444XXXX` (aşağıda).
Geçersizde `{ stored:'', display:'', valid:false, kind:null }`.

- `phone('02123334455')` → `{ stored:'+902123334455', display:'+90 (212) 333 44 55', kind:'landline' }`
- `phone('5321234567')` → `kind:'mobile'` (**cep davranışı v1.1.0 ile birebir aynıdır**)
- `phone('08503334455')` → `kind:'special'`
- `whatsapp(...)` yalnız `kind === 'mobile'` için link üretir; sabit hat/850'de `''`.
- `mask.phone(...)` artık cep dışındaki geçerli numaraları da maskeler:
  `+90 2** *** ** 55`. Cep için çıktı değişmemiştir (`+90 5** *** ** 67`).

**444 numaraları (v5.0.0, madde 52D):** 7 haneli `444XXXX` geçerlidir: `phone('444 12 34')` →
`{ stored:'+904441234', display:'444 12 34', kind:'special' }` (`4441234`, `0444 12 34`, `+90 444 12 34`
de aynı). `whatsapp` boş döner; `mask.phone` `+90 4** ** 34` yazar. Etiket fiilî uygulamadır:
BTK Ek-A1 aslına ulaşılamadı. 444 dışındaki 7 haneli numaralar ve hane sayısı yanlış `444…` girdileri hâlâ geçersizdir.

---

## Motor: `period` (v2.0.0'da eklendi)

Dönem / periyot aritmetiği. `date` motoru **biçimlendirir ve fark hesaplar**;
`period` **tarih üretir**. Bağımlılık tek yönlüdür: `period` → `date`.

Girdi ve çıktı ISO tarih metnidir (`"YYYY-AA-GG"`). Saat kısmı taşıyan girdiler
`date` kurallarına göre Europe/Istanbul gününe indirgenir.
**Geçersiz veya var olmayan takvim gününde tüm fonksiyonlar `null` döner.**

### `addDays(iso, days): string | null`
Gün ekler/çıkarır. `days` tam sayı olmalıdır.
`addDays('2026-08-31', 1) → '2026-09-01'` · `addDays('2024-02-28', 1) → '2024-02-29'`
· `addDays('2026-03-01', -1) → '2026-02-28'` · `addDays('2026-08-24', 1.5) → null`.

### `addMonths(iso, months): string | null`
Ay ekler/çıkarır. **Hedef ayda gün yoksa ay sonuna kırpar** (takvim aritmetiğinin
standart davranışı, "clamp"):
`addMonths('2026-01-31', 1) → '2026-02-28'` · `addMonths('2024-01-31', 1) → '2024-02-29'`
· `addMonths('2026-03-31', 1) → '2026-04-30'` · `addMonths('2026-01-15', -13) → '2024-12-15'`.

### `startOfMonth(iso)` · `endOfMonth(iso)`
`startOfMonth('2026-08-24') → '2026-08-01'` · `endOfMonth('2026-02-10') → '2026-02-28'`
· `endOfMonth('2024-02-10') → '2024-02-29'`.

### `quarterOf(iso): 1|2|3|4 | null` · `quarterRange(year, quarter): {start, end} | null`
Takvim çeyreği. `quarterOf('2026-08-24') → 3`
· `quarterRange(2026, 3) → { start: '2026-07-01', end: '2026-09-30' }`
· `quarterRange(2026, 5) → null`.

### `monthsBetween(isoA, isoB): number | null`
**Tam** ay sayısı; gün eşiği dolmadıysa ay sayılmaz.
`monthsBetween('2026-01-15', '2026-02-14') → 0` · `('2026-01-15', '2026-02-15') → 1`
· ters yönde negatif: `('2026-04-15', '2026-01-15') → -3`.

### `isBetween(iso, startIso, endIso): boolean | null`
Kapalı aralık (**uçlar dâhil**). `isBetween('2026-08-31', '2026-08-01', '2026-08-31') → true`.

---

## Motor: `collate` (v2.0.0'da eklendi)

Türkçe alfabetik sıralama. **`Intl.Collator` KULLANILMAZ** (ABACUS-SPEC §4.2);
sıra sabit bir alfabe tablosundan üretilir, sonuç her ortamda/sürümde aynıdır.

**Bağımlılık:** yalnız `internal/tr-case`. **`math`'e bağlı DEĞİLDİR — decimal.js taşımaz**
(tek başına paketlendiğinde ~1,4 KB).

**Alfabe sırası:** `a b c ç d e f g ğ h ı i j k l m n o ö p r s ş t u ü v y z` (29 harf).

**Bilinçli kararlar:**
- Alfabede bulunmayan **q, w, x** harfleri `z`'den SONRA sıralanır.
- **Şapkalı harfler** (â, î, û) şapkasız karşılıklarıyla **aynı** sırada kabul edilir
  (`compare('kâr','kar') → 0`).
- Sıra sınıfları: **noktalama < rakam < harf**.
- Büyük/küçük harf sırayı etkilemez (`compare('Çan','çan') → 0`).

> ⚠️ `collate.key` **SIRALAMA** anahtarıdır, **ARAMA** anahtarı değildir.
> Sıralama Türkçe harfleri ayrı harf olarak korur (ç ≠ c); arama ise onları
> katlamak ister. İkisi karıştırılmamalıdır.

### `key(value): string`
Sabit genişlikte kod üretir; düz `<` / `>` karşılaştırması Türkçe sırayı verir.
Boş/null/undefined girdide `''`.

### `compare(a, b): number`
`-1 | 0 | 1`. `Array.prototype.sort` ile doğrudan kullanılabilir.
`compare('can','çan') → -1` · `compare('ısı','iyi') → -1`.

### `sortBy(items, selector?): T[]`
Yeni dizi döner, **girdiyi değiştirmez**. Anahtar eleman başına bir kez hesaplanır.
Eşit anahtarlarda özgün sıra korunur (`Array.sort` ES2019'dan beri kararlıdır).
`sortBy(['zam','çam','dal']) → ['çam','dal','zam']`
(ham `Array.sort()` aynı girdide `['dal','zam','çam']` verir — motorun varlık sebebi).

---

## Yayınlanan ESLint yapılandırması

**v2.5.0'da eklendi.** Çekirdek artık `@snn/abacus-core/eslint` alt yolundan
paylaşılabilir bir ESLint **flat config** yayınlar.

**Neden var:** `money.format` alt birim (kuruş), `money.formatMajor` ana birim
(lira) okur. Bir geliştirici — veya bir AI asistanı — doğal olarak önce
`money.format`'a uzanır. Tutarlar ana birimde saklanıyorsa sonuç **100 kat**
hatalı çıkar ve hata **sessizdir**: ekranda makul görünen yanlış bir sayı.

```
money.formatMajor(1500)  ->  "₺1.500"
money.format(1500)       ->  "₺15"      ← aynı sayı, 100 kat fark
```

Bu, kırıcı bir yeniden adlandırma (`formatMinor` / `formatMajor`) yerine
seçilmiştir; o değişiklik MAJOR sürüm ve tüm tüketicilerde göç demektir.

### Kurulum

```js
// tüketicinin eslint.config.js dosyası
import abacus from '@snn/abacus-core/eslint';

export default [
  ...abacus.configs.recommended,
  // ... kendi yapılandırmanız
];
```

Varsayılan kapsam proje genelindeki ts / tsx / js / jsx dosyalarıdır. Daraltmak için:

```js
{ ...abacus.configs.recommended[0], files: ['src/ui/**'] }
```

### Neyi yakalar

| Çağrı | Sonuç |
|---|---|
| `money.format(v)` | **hata** — ana birimdeyse `money.formatMajor` önerilir |
| `money.compact(v)` | **hata** — ana birimdeyse `money.compactMajor` önerilir |
| `money.formatMajor(v)` · `money.compactMajor(v)` | temiz |
| `money.percent` · `money.parse` · `money.toMinor` · `money.toWords` | temiz |
| `date.format(v)` | temiz (kural `money` nesnesine bakar) |

### Bilinçli alt birim kullanımı

Tutarları gerçekten kuruş olarak tutan kod için doğru çağrı `money.format`'tır;
kural o durumda açıkça geçilir:

```ts
// eslint-disable-next-line no-restricted-properties -- tutar kuruş cinsinden
const etiket = money.format(satir.tutar_kurus);
```

⚠️ Kural **ada** bakar, **tipe** değil. `money.format` yazan her çağrıyı
işaretler; `format` adını başka bir nesneden çağıran kod etkilenmez. Buna
karşılık tutarı ara bir değişkene alıp çağıran kod (`const f = money.format`)
yakalanmaz — kural bir güvenlik ağıdır, kanıt değil.

`abacus.minorUnitGates` ile kural nesnelerini kendi `no-restricted-properties`
yapılandırmanızla birleştirebilirsiniz.

> Bu yapılandırmanın kendisi testlidir: `src/abacus/eslint-config.test.ts`
> ESLint'i programatik olarak koşturur ve kuralın gerçekten ne yakaladığını
> ölçer (AI-RULES §1 — her kuralın bir zorlayıcısı olur).
