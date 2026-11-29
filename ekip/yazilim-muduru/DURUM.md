# Yazılım Müdürü: durum

Son güncelleme: 2026-11-29 (5.0.0 kod kısmı yapıldı, commit yok)

## Açık

- 2026-11-29: 5.0.0 kodu hazır, dal `feat/v5-kod` (0869af8 üstünde), commit yok: 46B (TB-015 beş düzeltme), 52A, 52C, 52D, 52E, TB-013 adım 2. TB-015 ve TB-013 arşive taşındı. Kapı dört komut yeşil (1477 test). Sürüm numarası değişmedi (Belge Müdürü). Belge Müdürü'ne kalan: `MIGRATION-v5.md`, `SNN-ABACUS-CORE-MOTOR-DETAYLARI.md` (satır ~960-962 TYC, 994 yeniKayit, 1066-1068 company örnekleri, 1321 444 "kapsam dışı"), `ABACUS-SPEC.md`'de 444 ve company notu varsa.
- 2026-11-29: GHS-Panel göç ölçümü (TB-013: 6 kaynak, TB-015: `.stored`) 2026-09-24 tarihli, 5.0.0 öncesi yeniden ölçülmeli.
- Sahip kararı gereken küçük nokta: `company('ABC İNŞAAT')` → `Abc İnşaat` (ünlü içeren büyük harf dizisi kelime sayılır); `Limited Şirketi`/`Anonim Şirketi` `stored`'da tam kalır (kısaltma abbreviationSteps'te).
- 2026-11-26: `package.json` `files` listesine `MIGRATION-v4.md` eklendi; kilit testi `src/abacus/docs-claims.test.ts:818` (kökteki her `MIGRATION-v*.md` listede olmalı). Birleşmedi, commit yok. Tüketiciye ancak sonraki sürüm etiketiyle ulaşır.
- 2026-11-10: vitest, @vitest/mocker, @vitest/coverage-v8 4.1.12 birleşti (PR #73); vite 8.3.5 (PR #69) birleşti.
- GitHub güvenlik uyarıları: 1 açık: minimatch (#13), TB-016 kaydına bağlı (ölçüm 2026-11-10 13:46 UTC).

## Sahip kararı bekleyen

- 5.0.0 ne zaman açılır. Sahip kararı (2026-09-24): acele yok, bir sonraki ana sürümde yapılır.

## Biten (son 10)

Kaynak: `gh pr list --state merged`, 2026-11-08 doğrulandı.

- PR #68 (2026-10-18): brace-expansion 5.0.12.
- PR #67 (2026-10-18): source-map-js 1.2.2.
- PR #66 (2026-10-18): `math.amortize` (madde 51B) ve 4.4.0.
- PR #64 (2026-10-18): `fmtDecimalGrouped` eksi düzeltmesi, `compactNumber` (madde 49, 50).
- PR #63 (2026-10-17): `.gitattributes`, LF satır sonu.
- PR #61 (2026-10-16): `valueAt`, `accrual`, `median`, `taxFrom*`, `abbreviationSteps`.
- PR #58 (2026-09-28): `unit` hacim kategorisi (madde 47).
- PR #57 (2026-09-24): `newRegistration` eklendi (TB-013 adım 1).
- PR #56 (2026-09-24): K harfi "ka" okunur (madde 44D).
- PR #55 (2026-09-24): kısaltmaya hâl eki (TB-014).
