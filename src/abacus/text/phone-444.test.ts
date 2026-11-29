import { describe, expect, it } from 'vitest';
import { phone as maskPhone } from '../mask';
import { phone, whatsapp } from './index';

/**
 * Madde 52D — `444 XX XX` (7 haneli, ülke içinde alan kodsuz aranan) numaralar (Talep #20).
 *
 * Sahip kararı (2026-11-29): `stored: '+904441234'`, `display: '444 12 34'`, `kind: 'special'`.
 * Etiket: fiilî uygulama (AI-RULES §4.1, Sınır durumu 4). BTK Ulusal Numaralandırma Planı
 * (Numaralandırma Yönetmeliği Ek-A1) aslına ulaşılamadı; ayrıntı `text/index.ts` yorumunda.
 */
describe('text.phone — 444 XX XX', () => {
  const beklenen = { valid: true, kind: 'special', stored: '+904441234', display: '444 12 34' };

  it.each(['444 12 34', '4441234', '444 1234', '0444 12 34', '+90 444 12 34', '0 444 12 34', '90 444 12 34'])(
    '%j geçerli 444 numarasıdır',
    (raw) => {
      expect(phone(raw)).toMatchObject(beklenen);
      expect(phone(raw).raw).toBe(raw);
    },
  );

  it('444 dışındaki 7 haneli numara geçersiz kalır', () => {
    for (const raw of ['555 12 34', '2121234', '8501234', '4431234']) {
      expect(phone(raw).valid, raw).toBe(false);
      expect(phone(raw).kind, raw).toBeNull();
    }
  });

  it('444 ile başlayan ama hane sayısı yanlış girdi geçersiz kalır', () => {
    for (const raw of ['444 12 3', '444 12 345', '+90 444 12 3']) {
      expect(phone(raw).valid, raw).toBe(false);
    }
  });

  it('0850 davranışı değişmez', () => {
    expect(phone('0 850 123 45 67')).toMatchObject({
      valid: true,
      kind: 'special',
      stored: '+908501234567',
      display: '+90 (850) 123 45 67',
    });
  });

  it('10 haneli 4 ile başlayan coğrafi numara landline kalır', () => {
    expect(phone('04121112233').kind).toBe('landline');
  });

  it('whatsapp 444 için boş döner (yalnız cep numarasına link üretilir; karar 52D)', () => {
    expect(whatsapp('444 12 34')).toBe('');
  });

  it('mask.phone 7 haneli çekirdeği ilk hane ve son iki hane açık maskeler', () => {
    expect(maskPhone('444 12 34')).toBe('+90 4** ** 34');
    expect(maskPhone('+90 444 12 34')).toBe('+90 4** ** 34');
  });

  it('mask.phone 10 haneli numarada eski biçimi korur', () => {
    expect(maskPhone('05321234567')).toBe('+90 5** *** ** 67');
  });
});
