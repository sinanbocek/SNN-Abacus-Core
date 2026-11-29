# Teknik Borç Kütüğü

Fark edilen ama şimdi çözülmeyen sorunlar. **Açık borçlar için tek kaynak burasıdır.**
Kapanan kayıtlar: `docs/teknik-borc-arsiv.md`

> **Teknik borç nedir?** Bir işi hızlı bitirmek için kestirme yol kullanmak, sonradan
> ödenecek bir borç almak gibidir. Borç ödenmedikçe faizi (bakım zorluğu, hata riski) büyür.

> **Standart:** `~/.claude/standartlar-canli/standartlar/teknik-borc-standardi.md` · **Oluşturulma:** 2026-09-15 · **Açık:** 1 (P1: 0 · P2: 0 · P3: 1)

> **2026-09-15:** Kütük ilk kez oluşturuldu. Kayıtlar keşif turunda bulundu (dokümanlar, oturum günlüğü, kod, test/lint çıktıları); kritik iddialar bağımsız olarak yeniden ölçüldü. Ölçülemeyenler kayıt içinde "ölçülmedi/hipotez" diye belirtilmiştir.

## İçindekiler

- **🟢 P3 — Fırsatta:** TB-016

## Öncelikler

| Kod | Adı | Benzetme |
|---|---|---|
| P1 | Acil | Evde su kaçağı: bekledikçe hasar büyür |
| P2 | Planlı | Arabanın periyodik bakımı: bugün yürüyor ama ertelenirse arıza çıkar |
| P3 | Fırsatta | Dağınık dolap: rahatsız eder ama zarar vermez |

## Sözlük

| Terim | Türkçe karşılığı |
|---|---|
| NaN | JavaScript'te "sayı değil" anlamına gelen bozuk değer |
| Infinity | Sonsuz; hesap sınırı aşılınca çıkan değer |
| Test kapsamı (coverage) | Kodun yüzde kaçının testlerle sınandığı |
| Lint kuralı | Kod yazım hatalarını otomatik yakalayan denetim kuralı |
| Tüketici proje | Bu kütüphaneyi kullanan proje (GHS, Portföy, Yönetici Özeti, Günüm Var, trade-kasa) |
| Kırıcı değişiklik (major) | Kullanan projelerde kodun değişmesini gerektiren sürüm |
| Tanımlayıcı | Kodda bir şeye verilen ad: dosya adı, değişken, fonksiyon, tip |
| Turnike (CI kapısı) | Her değişiklikte otomatik çalışan, kuralı sağlamayan işi geçirmeyen denetim |
| Ünlü uyumu | Ekin ünlüsünün kelimenin son ünlüsüne uyması: ev-de, okul-da |
| Hâl eki | Ada gelen -de, -den, -e, -in, -i ekleri (İstanbul'da, THY'den) |
| Üst paket | Başka bir paketi çalışması için kullanan paket; alttakinin sürümüne izin verdiği aralığı o belirler |
| Unvan | Bir şirketin ya da kurumun resmî, tam adı (… Limited Şirketi, … Genel Müdürlüğü) |

---

---

## 🟢 P3 — Fırsatta

### TB-016 — minimatch 10.2.6 üst paket sınırı yüzünden 11.0.1'e çıkarılamıyor
- **Tespit Tarihi:** 2026-11-10 (bağımlılık uyarılarının taranması sırasında)
- **Öncelik:** P3 (Fırsatta)

#### 🟢 Sade Anlatım
- **Sorun ne?** Geliştirme araçlarının kullandığı küçük bir yardımcı paket (minimatch) eski sürümde duruyor. Yeni sürümü çıkmış ama onu kullanan büyük araçlar henüz yeni sürüme geçmedi.
- **Benzetme:** Bir cihazın içindeki yedek parçayı değiştirmek istiyorsunuz ama cihazın üreticisi yalnız eski model parçaya göre tasarlamış. Zorla yeni parçayı takarsanız cihaz çalışmayabilir.
- **Çözülmezse ne olur?** Uyarı açık kalır. Bu paket yalnız geliştirme sırasında kullanılıyor; yayınlanan pakete girmiyor.
- **Senden beklenen karar:** Yok. Sahip kararı (2026-11-10): uyarı açık kalır, kütüğe yazılır.

#### 🔧 Teknik Detay
- **Açıklama:** `minimatch` kurulu 10.2.6, ilk düzeltme sürümü 11.0.1. Dependabot uyarısı #13. Kapsam: geliştirme; `package.json`'da doğrudan bağımlılık değil, başka paketlerin getirdiği bağımlılık. Ölçüm 2026-11-10. Üst paketlerin en son sürümleri de 10. seriyi istiyor: `eslint 10.14.0` → `^10.2.6`, `@eslint/config-array 0.23.5` → `^10.2.4`, `@typescript-eslint/typescript-estree 8.72.2` → `^10.2.2`.
- **Etki:** Yalnız geliştirme ortamı (lint). Yayınlanan paket ve tüketici projeler etkilenmez.
- **Çözüm yönü:** `eslint` ailesi minimatch 11. seriye izin verdiğinde normal yükseltme yapılır; sonra Dependabot uyarısının kapandığı ölçülür.
- **Neden Şimdi Çözülmüyor:** Üst paketlerin en son sürümleri de 10. seriyi istiyor; normal yükseltme kapatamaz. `overrides` ile ana sürümü zorlamak eslint'i bozabilir. Sahip kararı (2026-11-10): uyarı açık kalır.
- **Bağlı kalemler:** Yok.
