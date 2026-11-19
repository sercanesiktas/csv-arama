#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { uret } from '../src/uret.js';

const KULLANIM = `Kullanım: csv-arama <dosya.csv> [seçenekler]

  --cikti <klasör>      Çıktı klasörü (varsayılan docs)
  --baslik <metin>      Sayfa başlığı
  --aciklama <metin>    Sayfa açıklaması
  --kart <sütun>        Kart başlığı sütunu (varsayılan ilk sütun)
  --arama <a,b>         Aranacak sütunlar (varsayılan yalnızca kart sütunu)
  --filtre <a,b>        Açılır filtre olacak sütunlar
  --goster <a,b>        Kartta ek metin olarak gösterilecek sütunlar
  --baglanti <sütun>    Kart başlığını bağlantı yapacak sütun (http/https)
  --sayfa <n>           Her seferde gösterilecek sonuç (varsayılan 40)
  --alt-baglanti <a|m>  Başlık altına "adres|metin" bağlantısı
  -h, --help            Bu yardım
`;

const liste = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

try {
  const argv = process.argv.slice(2);
  if (!argv.length || argv.includes('-h') || argv.includes('--help')) {
    process.stdout.write(KULLANIM);
    process.exit(argv.length ? 0 : 2);
  }

  let dosya = null;
  const o = { cikti: 'docs' };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    const deger = () => {
      if (i + 1 >= argv.length) throw new Error(`${x} için değer gerekli`);
      return argv[++i];
    };
    if (x === '--cikti') o.cikti = deger();
    else if (x === '--baslik') o.baslik = deger();
    else if (x === '--aciklama') o.aciklama = deger();
    else if (x === '--kart') o.kart = deger();
    else if (x === '--arama') o.arama = liste(deger());
    else if (x === '--filtre') o.filtre = liste(deger());
    else if (x === '--goster') o.goster = liste(deger());
    else if (x === '--baglanti') o.baglanti = deger();
    else if (x === '--sayfa') o.sayfa = Number(deger());
    else if (x === '--alt-baglanti') o.altBaglanti = deger();
    else if (x.startsWith('-')) throw new Error(`Bilinmeyen seçenek: ${x}`);
    else dosya = x;
  }
  if (!dosya) throw new Error('CSV dosyası verilmedi');

  o.csv = readFileSync(dosya, 'utf8');
  const s = uret(o);
  console.log(`${s.kayit} kayıt, ${s.sutunlar.length} sütun yazıldı: ${s.cikti}/index.html, ${s.cikti}/veri.json`);
} catch (e) {
  console.error(`Hata: ${e.message}`);
  process.exit(2);
}
