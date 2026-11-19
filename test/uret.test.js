import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { uret } from '../src/uret.js';

const kok = join(dirname(fileURLToPath(import.meta.url)), '..');
const csv = readFileSync(join(kok, 'test', 'veri', 'ornek.csv'), 'utf8');
const gecici = () => mkdtempSync(join(tmpdir(), 'csv-arama-'));
const ayar = { kart: 'ad', arama: ['ad', 'aciklama'], filtre: ['kategori'], goster: ['aciklama'], baglanti: 'adres' };

test('iki dosya yazılır, yalnızca kullanılan sütunlar veri dosyasındadır', () => {
  const cikti = gecici();
  const s = uret({ csv, cikti, ...ayar });
  assert.equal(s.kayit, 6);
  const veri = JSON.parse(readFileSync(join(cikti, 'veri.json'), 'utf8'));
  assert.deepEqual(veri.sutunlar.sort(), ['aciklama', 'ad', 'adres', 'kategori']);
  assert.equal(veri.satirlar.length, 6);
  const csvSutunSayisi = 4;
  assert.equal(veri.satirlar[0].length, csvSutunSayisi);
});

test('kullanılmayan sütun veri dosyasına yazılmaz', () => {
  const cikti = gecici();
  uret({ csv, cikti, kart: 'ad' });
  const veri = JSON.parse(readFileSync(join(cikti, 'veri.json'), 'utf8'));
  assert.deepEqual(veri.sutunlar, ['ad']);
});

test('varsayılanlar: kart ilk sütun, arama yalnızca kart', () => {
  const cikti = gecici();
  uret({ csv, cikti });
  const html = readFileSync(join(cikti, 'index.html'), 'utf8');
  assert.match(html, /"baslik":"ad"/);
  assert.match(html, /"arama":\["ad"\]/);
});

test('olmayan sütun anlaşılır hata verir', () => {
  assert.throws(() => uret({ csv, cikti: gecici(), kart: 'yok' }), /"yok" sütunu CSV'de yok\. Sütunlar: ad, kategori/);
  assert.throws(() => uret({ csv, cikti: gecici(), filtre: ['x'] }), /filtre/);
});

test('boş CSV ve geçersiz sayfa boyutu hata verir', () => {
  assert.throws(() => uret({ csv: 'a,b\n', cikti: gecici() }), /boş/);
  assert.throws(() => uret({ csv, cikti: gecici(), sayfa: 0 }), /sayfa/);
});

test('başlık HTML olarak kaçırılır', () => {
  const cikti = gecici();
  uret({ csv, cikti, baslik: '<script>alert(1)</script> "x"' });
  const html = readFileSync(join(cikti, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /<title><script>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt; &quot;x&quot;/);
});

test('sütun adı sayfaya gömülürken </script> sayfayı kıramaz', () => {
  const cikti = gecici();
  const tuzak = 'a</script><script>alert(1)</script>';
  uret({ csv: `${tuzak},b\n1,2\n`, cikti, kart: tuzak });
  const html = readFileSync(join(cikti, 'index.html'), 'utf8');
  assert.equal((html.match(/<script>/g) ?? []).length, 1, 'yalnızca tek script bloğu olmalı');
  assert.match(html, /\\u003c\/script>/);
});

test('altBaglanti yalnızca http ve https kabul eder', () => {
  assert.throws(() => uret({ csv, cikti: gecici(), altBaglanti: 'javascript:alert(1)|x' }), /http/);
  const cikti = gecici();
  uret({ csv, cikti, altBaglanti: 'https://example.com|Depo' });
  assert.match(readFileSync(join(cikti, 'index.html'), 'utf8'), /<a href="https:\/\/example\.com">Depo<\/a>/);
});

test('arama mantığı sayfaya gömülür', () => {
  const cikti = gecici();
  uret({ csv, cikti });
  const html = readFileSync(join(cikti, 'index.html'), 'utf8');
  assert.match(html, /function duzle\(/);
  assert.doesNotMatch(html, /export function/);
});

// --- komut satırı -------------------------------------------------------------------------------------
const cli = join(kok, 'bin', 'csv-arama.js');
const calistir = (args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });

test('cli: üretir ve özet yazar', () => {
  const cikti = gecici();
  const r = calistir([join(kok, 'test', 'veri', 'ornek.csv'), '--cikti', cikti, '--kart', 'ad', '--filtre', 'kategori']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /6 kayıt/);
  assert.ok(existsSync(join(cikti, 'index.html')));
});

test('cli: kullanım hataları 2 ile çıkar', () => {
  assert.equal(calistir([]).status, 2);
  assert.equal(calistir(['--yok']).status, 2);
  assert.equal(calistir(['/olmayan.csv']).status, 2);
  assert.equal(calistir([join(kok, 'test', 'veri', 'ornek.csv'), '--kart', 'yok']).status, 2);
  assert.equal(calistir(['--help']).status, 0);
});
