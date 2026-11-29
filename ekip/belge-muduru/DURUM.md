# Belge Müdürü: durum

Son güncelleme: 2026-11-29 (5.0.0 sürüm hazırlığı yapıldı, commit bekliyor)

## Açık

- 5.0.0 hazırlığı commit bekliyor. Genel Müdür'e kalanlar: `GERI-BILDIRIM-KAYDI.md` sürüm sütunu ve `## Kaynak raporlar` tablosunda `yayınlanmadı (main)` satırları (iş tarifi dışı bırakıldı); `ekip/PANO.md` ve Yazılım Müdürü DURUM'unda `MIGRATION-v4`/4.x izleri.
- GHS-Panel `yeniKayit` sayımı ana çalışma ağacında 9 satır (6 kaynak, 3 test); `.claude/worktrees` altındaki kopyalar sayılmadı.

## Sahip kararı bekleyen

Yok.

## Biten (son 10)

Kaynak: git geçmişi, 2026-11-08 doğrulandı. Belge işleri kurulumdan önce ayrı kayda alınmıyordu.

- 2026-11-29: 5.0.0 hazırlığı: `package.json`/`package-lock.json` 5.0.0, CHANGELOG `## [5.0.0] - 2026-11-29` + tüketiciye söz, `MIGRATION-v5.md` yeni (`files` listesinde; `docs-claims.test.ts` her MIGRATION-v*.md'nin listede olmasını zaten denetliyor), README/INSTALL `^5.0.0`, MOTOR-DETAYLARI company/title/plate/444 satırları ve "v5.0 serisi". `package.json` `MIGRATION-v4.md` zaten listedeydi (eski açık madde kapandı). Geçti: beceri:dogrula, surum:toplu --base 4.4.0, lint, tsc, test:coverage (67 dosya, 1477 test).
- 2026-11-26: `AI-RULES.md` iki `^3.x` izi güncellendi (satır 124 genel kalıp, satır 274 "O günkü" tarihsel ifade). Belge kilit testleri geçti (385). Commit bekliyor.
- 2026-11-26: README.md ve INSTALL.md kurulum satırı `#semver:^3.0.0` iken `^4.4.0` yapıldı; MIGRATION-v4.md bağlantısı eklendi. Belge kilit testleri geçti (384). Commit bekliyor.
- Commit `7dec036` (2026-10-18): 4.4.0 toplu sürüm hazırlığı.
