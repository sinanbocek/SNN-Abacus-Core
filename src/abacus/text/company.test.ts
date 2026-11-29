import { describe, expect, it } from 'vitest';
import { abbreviationSteps, company, name, title } from './index';

/**
 * 5.0.0 — `company()` yeniden yazımı (madde 46B / TB-015 beş düzeltme, 52A, 52C, 52E).
 *
 * İlke: `stored` tam, normalleşmiş unvandır (boşluk + harf düzeni + şirket eki yazımı).
 * Kelime kısaltma YAPMAZ; kısaltma çağıranın işidir (`abbreviationSteps`, madde 46A).
 * Girdi zaten kısaltılmış yazılmışsa (`SAN.`, `TİC.`, `LTD.ŞTİ`) kısaltmalar korunur, açılmaz
 * (açmak 46D, ertelendi). `display === stored`.
 */
describe('company — madde 52A kabul testleri (Talep #20)', () => {
  it('bitişik yazılmış kısaltmalar parçalanır, harf düzeni düzelir', () => {
    expect(company('ÖRNEK AMBALAJ SAN.VE TİC.LTD.ŞTİ').stored).toBe('Örnek Ambalaj San. ve Tic. Ltd. Şti.');
    expect(company('KUZEY OTOMOTİV TİC.A.Ş.').stored).toBe('Kuzey Otomotiv Tic. A.Ş.');
  });

  it('display her zaman stored ile aynıdır (kısaltma çağıranın işidir)', () => {
    for (const raw of ['ÖRNEK AMBALAJ SAN.VE TİC.LTD.ŞTİ', 'Deneme Gıda Sanayi ve Ticaret A.Ş.', 'abc']) {
      const r = company(raw);
      expect(r.display).toBe(r.stored);
    }
  });

  it('raw girdinin kendisidir ve boş girdi geçersizdir', () => {
    expect(company('ÖRNEK  SAN.VE').raw).toBe('ÖRNEK  SAN.VE');
    expect(company('')).toEqual({ stored: '', display: '', raw: '', valid: false });
    expect(company('   ').valid).toBe(false);
  });
});

describe('company — 46B/1: stored tam unvanı tutar, kelime kısaltma yapmaz', () => {
  it('uzun yazılmış unvan uzun kalır; kısa gösterim abbreviationSteps ile alınır', () => {
    const stored = company('abc sanayi ve ticaret limited şirketi').stored;
    expect(stored).toBe('Abc Sanayi ve Ticaret Limited Şirketi');
    expect(abbreviationSteps(stored).pop()).toBe('Abc San. ve Tic. Ltd. Şti.');
  });

  it('sektör kelimeleri (İnşaat, İthalat, İhracat, Pazarlama) açık kalır', () => {
    expect(company('xyz inşaat anonim şirketi').stored).toBe('Xyz İnşaat Anonim Şirketi');
    expect(company('deniz ithalat ihracat ltd şti').stored).toBe('Deniz İthalat İhracat Ltd. Şti.');
    expect(company('tyc grup pazarlama').stored).toBe('Tyc Grup Pazarlama');
  });

  it('girdi zaten kısaltılmışsa kısaltmalar korunur, açılmaz', () => {
    expect(company('öz san. tic. a.ş.').stored).toBe('Öz San. Tic. A.Ş.');
    expect(company('XYZ İNŞ. SAN. TİC. LTD. ŞTİ.').stored).toBe('XYZ İnş. San. Tic. Ltd. Şti.');
  });

  it('bağlaç ilk kelime değilse küçük, ilk kelimeyse büyük yazılır', () => {
    expect(company('abc ve xyz').stored).toBe('Abc ve Xyz');
    expect(company('ve abc').stored).toBe('Ve Abc');
  });
});

describe('company — 46B/2: Sanayi ve Ticaret yalnız unvan sonundaki ek dizisinde ele alınır', () => {
  it('Sanayi Mahallesi ve Ticaret Odası gibi adlara dokunulmaz', () => {
    expect(company('Sanayi Mahallesi Muhtarlığı').stored).toBe('Sanayi Mahallesi Muhtarlığı');
    expect(company('Ticaret Odası').stored).toBe('Ticaret Odası');
    expect(company('Ankara Ticaret Odası Başkanlığı').stored).toBe('Ankara Ticaret Odası Başkanlığı');
  });

  it('ek dizisindeki kısaltma yazımı tek biçime gelir', () => {
    expect(company('ABC SAN VE TİC A.Ş.').stored).toBe('Abc San. ve Tic. A.Ş.');
  });
});

describe('company — 46B/3: noktayla bitişik yazım parçalanır', () => {
  it('SAN.VE TİC.LTD.ŞTİ ve İNŞ.SAN.TİC.LTD.ŞTİ.', () => {
    expect(company('SAN.VE TİC.LTD.ŞTİ').stored).toBe('San. ve Tic. Ltd. Şti.');
    expect(company('XYZ İNŞ.SAN.TİC.LTD.ŞTİ.').stored).toBe('XYZ İnş. San. Tic. Ltd. Şti.');
  });

  it('alan adları ve rakamlı sayılar bozulmaz', () => {
    expect(company('ÖRNEK ABC.COM.TR LTD ŞTİ').stored).toBe('Örnek Abc.com.tr Ltd. Şti.');
    expect(company('www.ornek.com').stored).toBe('Www.ornek.com');
    expect(company('ÖRNEK 1.500 A.Ş.').stored).toBe('Örnek 1.500 A.Ş.');
  });
});

describe('company — 46B/4: büyük harf kısaltma korunur (sınır açık)', () => {
  it('noktalı baş harf dizisi korunur', () => {
    expect(company('T.C. ÇEVRE VE ŞEHİRCİLİK BAKANLIĞI').stored).toBe('T.C. Çevre ve Şehircilik Bakanlığı');
  });

  it('ünlüsü olmayan büyük harf dizisi (THY, PTT, SGK) kısaltma sayılır ve korunur', () => {
    expect(company('THY TEKNİK A.Ş.').stored).toBe('THY Teknik A.Ş.');
    expect(company('PTT GENEL MÜDÜRLÜĞÜ').stored).toBe('PTT Genel Müdürlüğü');
  });

  it('ünlü içeren büyük harf kelime kısaltma sanılmaz (çekirdek tahmin etmez, madde 44C)', () => {
    expect(company('ÖRNEK KARTON LTD ŞTİ').stored).toBe('Örnek Karton Ltd. Şti.');
    expect(company('EGE ÇAM A.Ş.').stored).toBe('Ege Çam A.Ş.');
  });

  it('SINIR: ünlü içeren harf dizisi (ABC) kelimeden ayırt edilemez, kelime gibi yazılır', () => {
    expect(company('ABC İNŞAAT').stored).toBe('Abc İnşaat');
  });

  it('küçük harfli girdi kısaltma sayılmaz (yalnız büyük harf dizisi korunur)', () => {
    expect(company('thy teknik').stored).toBe('Thy Teknik');
  });
});

describe('company — 46B/5: TYC çekirdek listesinden çıktı (tek şirkete özgü)', () => {
  it('title küçük harfli tyc yazımını özel adlandırmaz', () => {
    expect(title('tyc grup')).toBe('Tyc Grup');
  });
});

describe('company — 52C: ASCII yazım tanınır (yalnız şirket eki dizisinde)', () => {
  it('A.S, A.S., AS sondaki ek olarak A.Ş. olur', () => {
    expect(company('DENEME GIDA A.S').stored).toBe('Deneme Gıda A.Ş.');
    expect(company('DENEME GIDA A.S.').stored).toBe('Deneme Gıda A.Ş.');
    expect(company('DENEME GIDA AS').stored).toBe('Deneme Gıda A.Ş.');
    expect(company('DENEME GIDA AŞ').stored).toBe('Deneme Gıda A.Ş.');
  });

  it('AS ilk kelime ya da ortada ise ek sayılmaz', () => {
    expect(company('AS DENEME').stored).toBe('As Deneme');
    expect(company('DENEME AS GIDA').stored).toBe('Deneme As Gıda');
  });

  it('LTD STI, LTD. STI., LTD.STI Ltd. Şti. olur', () => {
    expect(company('ÇINAR KARTON LTD STI').stored).toBe('Çınar Karton Ltd. Şti.');
    expect(company('ÇINAR KARTON LTD. STI.').stored).toBe('Çınar Karton Ltd. Şti.');
    expect(company('ÇINAR KARTON LTD.STI').stored).toBe('Çınar Karton Ltd. Şti.');
    expect(company('Çınar Karton LTD ŞTİ').stored).toBe('Çınar Karton Ltd. Şti.');
  });

  it('ek dizisindeki SANAYI ve TICARET doğru harfle yazılır (tam unvan, kısaltma yok)', () => {
    const stored = company('DENEME GIDA SANAYI VE TICARET A.S.').stored;
    expect(stored).toBe('Deneme Gıda Sanayi ve Ticaret A.Ş.');
    expect(abbreviationSteps(stored).pop()).toBe('Deneme Gıda San. ve Tic. A.Ş.');
  });

  it('LIMITED SIRKETI ve ANONIM SIRKETI ek dizisinde tam kalır, Türkçe harfle yazılır', () => {
    expect(company('ABC SANAYI VE TICARET LIMITED SIRKETI').stored).toBe('Abc Sanayi ve Ticaret Limited Şirketi');
    expect(company('ABC ANONIM SIRKETI').stored).toBe('Abc Anonim Şirketi');
  });

  it('ek dizisinin DIŞINDA kalan kelimenin I davranışı değişmez (madde 52B ertelendi)', () => {
    expect(company('GIDA ISPARTA SANAYI').stored).toBe('Gıda Isparta Sanayi');
    expect(title('ALI IHSAN YILMAZ')).toBe('Alı Ihsan Yılmaz');
    expect(name('ALI IHSAN YILMAZ').stored).toBe('Alı Ihsan Yılmaz');
  });
});

describe('company — 52E: Ltd. Şti. her yerde boşluklu', () => {
  it('zaten doğru yazılmış unvan aynen kalır', () => {
    expect(company('Örnek Ambalaj Ltd. Şti.').stored).toBe('Örnek Ambalaj Ltd. Şti.');
  });

  it('bitişik Ltd.Şti. boşluklanır', () => {
    expect(company('Örnek Ambalaj Ltd.Şti.').stored).toBe('Örnek Ambalaj Ltd. Şti.');
  });

  it('abbreviationSteps çıktısı da boşluklu Ltd. Şti. yazar', () => {
    expect(abbreviationSteps('TYC Grup Yapı Limited Şirketi').pop()).toBe('TYC Grup Yapı Ltd. Şti.');
    expect(abbreviationSteps('ÖRNEK LİMİTED ŞİRKETİ').pop()).toBe('ÖRNEK LTD. ŞTİ.');
  });
});
