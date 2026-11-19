import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { csvAyristir } from './csv.js';

const kok = dirname(fileURLToPath(import.meta.url));

const htmlKacir = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Sayfaya gömülen JSON: </script> ve <!-- dizilerinin sayfayı bozmaması için < işareti kaçırılır. */
const guvenliJson = (nesne) =>
  JSON.stringify(nesne)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

/**
 * @param {object} o
 * @param {string} o.csv           CSV dosyasının metni (ilk satır sütun adları)
 * @param {string} o.cikti         Dosyaların yazılacağı klasör
 * @param {string} [o.baslik]      Sayfa başlığı
 * @param {string} [o.aciklama]    Sayfa açıklaması (meta)
 * @param {string} [o.kart]        Kart başlığı olacak sütun, varsayılan ilk sütun
 * @param {string[]} [o.arama]     Aranacak sütunlar, varsayılan yalnızca kart sütunu
 * @param {string[]} [o.filtre]    Açılır filtre olacak sütunlar
 * @param {string[]} [o.goster]    Kartta ek metin olarak gösterilecek sütunlar
 * @param {string} [o.baglanti]    Kart başlığını bağlantı yapacak sütun (yalnızca http/https)
 * @param {number} [o.sayfa]       Her seferde gösterilecek sonuç sayısı
 * @param {string} [o.altBaglanti] "adres|metin" biçiminde başlık altı bağlantı
 */
export function uret(o) {
  const satirlar = csvAyristir(o.csv);
  if (!satirlar.length) throw new Error('CSV boş ya da yalnızca başlık satırı var');
  const sutunlar = Object.keys(satirlar[0]);

  const kart = o.kart ?? sutunlar[0];
  const arama = o.arama?.length ? o.arama : [kart];
  const filtre = o.filtre ?? [];
  const goster = o.goster ?? [];
  const baglanti = o.baglanti ?? null;

  for (const [ad, liste] of [['kart', [kart]], ['arama', arama], ['filtre', filtre], ['goster', goster], ['baglanti', baglanti ? [baglanti] : []]]) {
    for (const s of liste) {
      if (!sutunlar.includes(s)) throw new Error(`${ad}: "${s}" sütunu CSV'de yok. Sütunlar: ${sutunlar.join(', ')}`);
    }
  }
  const sayfa = o.sayfa ?? 40;
  if (!Number.isInteger(sayfa) || sayfa < 1) throw new Error('sayfa pozitif bir tam sayı olmalı');

  // yalnızca kullanılan sütunlar veri dosyasına yazılır
  const kullanilan = [...new Set([kart, ...arama, ...filtre, ...goster, ...(baglanti ? [baglanti] : [])])];
  const veri = { sutunlar: kullanilan, satirlar: satirlar.map((s) => kullanilan.map((k) => s[k])) };

  const araJs = readFileSync(join(kok, 'ara.js'), 'utf8').replace(/^export /gm, '');
  let altBaglanti = '';
  if (o.altBaglanti) {
    const [adres, metin] = o.altBaglanti.split('|');
    if (!/^https?:\/\//i.test(adres)) throw new Error('altBaglanti http ya da https ile başlamalı');
    altBaglanti = ` <a href="${htmlKacir(adres)}">${htmlKacir(metin || adres)}</a>`;
  }

  const filtreKutulari = filtre
    .map((s, i) => `<select id="f-${i}" aria-label="${htmlKacir(s)}"><option value="">Tüm ${htmlKacir(s)}</option></select>`)
    .join('\n    ');

  const ayar = { baslik: kart, arama, filtre, goster, baglanti, sayfa };
  const baslik = o.baslik ?? 'Arama';
  const html = readFileSync(join(kok, 'sablon.html'), 'utf8')
    .replaceAll('__BASLIK__', htmlKacir(baslik))
    .replace('__ACIKLAMA__', htmlKacir(o.aciklama ?? `${baslik}: ${satirlar.length} kayıtta arama`))
    .replace('__ALT_BAGLANTI__', () => altBaglanti)
    .replace('__FILTRE_KUTULARI__', () => filtreKutulari)
    .replace('__AYAR__', () => guvenliJson(ayar))
    .replace('__ARA_JS__', () => araJs);

  mkdirSync(o.cikti, { recursive: true });
  writeFileSync(join(o.cikti, 'index.html'), html);
  writeFileSync(join(o.cikti, 'veri.json'), JSON.stringify(veri));

  return { kayit: satirlar.length, sutunlar: kullanilan, cikti: o.cikti };
}
