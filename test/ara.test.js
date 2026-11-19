import test from 'node:test';
import assert from 'node:assert/strict';
import { duzle, hazirla, ara } from '../src/ara.js';

const satirlar = [
  { ad: 'İyileştirme önerisi', kategori: 'metin' },
  { ad: 'Işık ve gölge', kategori: 'gorsel' },
  { ad: 'Şeker fiyatları', kategori: 'metin' },
  { ad: 'Çiçek bahçesi', kategori: 'gorsel' },
  { ad: 'iğne iplik', kategori: 'kod' },
];
const indeks = hazirla(satirlar, ['ad']);
const adlar = (r) => r.map((x) => x.ad);

test('duzle: Türkçe harfler sadeleşir', () => {
  assert.equal(duzle('İyileştirme'), 'iyilestirme');
  assert.equal(duzle('IŞIK'), 'isik');
  assert.equal(duzle('Çiçek Ğüzel Öğün'), 'cicek guzel ogun');
  assert.equal(duzle(42), '42');
});

test('ara: aksansız yazım aksanlı kaydı bulur', () => {
  assert.deepEqual(adlar(ara(indeks, 'iyilestirme')), ['İyileştirme önerisi']);
  assert.deepEqual(adlar(ara(indeks, 'seker')), ['Şeker fiyatları']);
  assert.deepEqual(adlar(ara(indeks, 'cicek')), ['Çiçek bahçesi']);
});

test('ara: aksanlı yazım da bulur', () => {
  assert.deepEqual(adlar(ara(indeks, 'ŞEKER')), ['Şeker fiyatları']);
  assert.deepEqual(adlar(ara(indeks, 'ışık')), ['Işık ve gölge']);
});

test('ara: bütün kelimeler geçmeli, sırası önemsiz', () => {
  assert.deepEqual(adlar(ara(indeks, 'golge isik')), ['Işık ve gölge']);
  assert.deepEqual(adlar(ara(indeks, 'isik seker')), []);
});

test('ara: boş sorgu hepsini döner, kelime yoksa boş', () => {
  assert.equal(ara(indeks, '').length, 5);
  assert.equal(ara(indeks, '   ').length, 5);
  assert.equal(ara(indeks, 'yokboyle').length, 0);
});

test('ara: filtre tam eşleşme, boş filtre uygulanmaz', () => {
  assert.deepEqual(adlar(ara(indeks, '', { kategori: 'gorsel' })), ['Işık ve gölge', 'Çiçek bahçesi']);
  assert.equal(ara(indeks, '', { kategori: '' }).length, 5);
  assert.deepEqual(adlar(ara(indeks, 'cicek', { kategori: 'metin' })), []);
});

test('hazirla: birden çok sütunda arar, eksik sütun hata vermez', () => {
  const i = hazirla([{ a: 'Merhaba', b: 'dünya' }, { a: 'x' }], ['a', 'b']);
  assert.equal(ara(i, 'dunya').length, 1);
  assert.equal(ara(i, 'x').length, 1);
});
