// Gerçek tarayıcıda uçtan uca test. Playwright kurulu değilse atlanır.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { uret } from '../src/uret.js';

const kok = join(dirname(fileURLToPath(import.meta.url)), '..');
let chromium = null;
try {
  chromium = createRequire(import.meta.url)('playwright').chromium;
} catch { /* playwright yok */ }

const atla = chromium ? false : 'playwright kurulu değil';

async function sayfaAc(csvMetni, secenek, is) {
  const cikti = mkdtempSync(join(tmpdir(), 'csv-arama-e2e-'));
  uret({ csv: csvMetni, cikti, ...secenek });
  const sunucu = createServer((req, res) => {
    const yol = req.url === '/' ? '/index.html' : req.url;
    try {
      const icerik = readFileSync(join(cikti, yol));
      res.writeHead(200, { 'content-type': yol.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' });
      res.end(icerik);
    } catch {
      res.writeHead(404); res.end();
    }
  });
  await new Promise((c) => sunucu.listen(0, '127.0.0.1', c));
  const tarayici = await chromium.launch();
  try {
    const sayfa = await tarayici.newPage();
    const hatalar = [];
    sayfa.on('pageerror', (e) => hatalar.push(e.message));
    await sayfa.goto(`http://127.0.0.1:${sunucu.address().port}/`);
    await sayfa.waitForSelector('#liste li');
    await is(sayfa, hatalar);
  } finally {
    await tarayici.close();
    await new Promise((c) => sunucu.close(c));
  }
}

const csv = readFileSync(join(kok, 'test', 'veri', 'ornek.csv'), 'utf8');
const ayar = { kart: 'ad', arama: ['ad', 'aciklama'], filtre: ['kategori'], goster: ['aciklama'], baglanti: 'adres', baslik: 'Deneme' };

test('sayfa: kayıt sayısı, Türkçe arama, filtre', { skip: atla }, async () => {
  await sayfaAc(csv, ayar, async (s, hatalar) => {
    assert.equal(await s.textContent('#toplam'), '6');
    assert.match(await s.textContent('#sayi'), /^6 sonuç/);

    await s.fill('#q', 'iyilestirme');
    assert.match(await s.textContent('#sayi'), /^1 sonuç/);
    assert.match(await s.textContent('#liste li .baslik'), /İyileştirme önerisi/);

    await s.fill('#q', 'ŞEKER');
    assert.match(await s.textContent('#sayi'), /^1 sonuç/);

    await s.fill('#q', '');
    await s.selectOption('#f-0', 'gorsel');
    assert.match(await s.textContent('#sayi'), /^2 sonuç/);

    await s.fill('#q', 'zzzzqx');
    assert.match(await s.textContent('#sayi'), /^0 sonuç/);
    assert.deepEqual(hatalar, []);
  });
});

test('sayfa: bağlantı yalnızca http/https ise verilir', { skip: atla }, async () => {
  await sayfaAc(csv, ayar, async (s) => {
    await s.fill('#q', 'iyilestirme');
    assert.equal(await s.getAttribute('#liste li a.baslik', 'href'), 'https://example.com/1');

    await s.fill('#q', 'seker'); // adresi javascript: olan satır
    assert.equal(await s.getAttribute('#liste li .baslik', 'href'), null);
  });
});

test('sayfa: HTML içeren veri metin olarak gösterilir, çalıştırılmaz', { skip: atla }, async () => {
  await sayfaAc(csv, ayar, async (s, hatalar) => {
    await s.fill('#q', 'onerror');
    assert.match(await s.textContent('#liste li .baslik'), /<img src=x onerror=alert\(1\)>/);
    assert.equal(await s.locator('#liste img').count(), 0);
    assert.equal(await s.locator('#liste script').count(), 0);
    assert.deepEqual(hatalar, []);
  });
});

test('sayfa: daha fazla göster sayfalaması', { skip: atla }, async () => {
  const satir = Array.from({ length: 25 }, (_, i) => `kayit ${i},x`).join('\n');
  await sayfaAc(`ad,k\n${satir}\n`, { kart: 'ad', sayfa: 10 }, async (s) => {
    assert.equal(await s.locator('#liste li').count(), 10);
    await s.click('#daha');
    assert.equal(await s.locator('#liste li').count(), 20);
    await s.click('#daha');
    assert.equal(await s.locator('#liste li').count(), 25);
    assert.equal(await s.locator('#daha').isHidden(), true);
  });
});
