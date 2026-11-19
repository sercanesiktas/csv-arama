# csv-arama

Bir CSV dosyasından, GitHub Pages ya da herhangi bir statik barındırmada yayınlanabilecek bir arama sayfası üreten komut satırı aracı. Sunucu gerekmez, sayfa veriyi tarayıcıda arar. Türkçe harflere duyarlıdır: `isim` araması `İsim` kaydını, `seker` araması `Şeker` kaydını bulur.

Çalışma zamanı bağımlılığı yoktur. Üretilen sayfa dışarıdan hiçbir dosya ya da kütüphane yüklemez, açık ve koyu temayı destekler, telefonda da çalışır.

## Kurulum

Node.js 18 veya üzeri gerekir. Paket henüz npm'e yayımlanmamıştır.

```bash
git clone https://github.com/sercanesiktas/csv-arama.git
cd csv-arama
node bin/csv-arama.js --help
```

## Kullanım

```bash
node bin/csv-arama.js urunler.csv \
  --baslik "Ürün arama" \
  --kart ad \
  --arama ad,aciklama \
  --filtre kategori \
  --goster aciklama \
  --baglanti adres \
  --cikti docs
```

Bu komut `docs/index.html` ve `docs/veri.json` dosyalarını yazar. CSV'nin ilk satırı sütun adlarıdır.

| Seçenek | Açıklama |
|---|---|
| `--cikti <klasör>` | Çıktı klasörü. Varsayılan `docs`. |
| `--baslik <metin>` | Sayfa başlığı. |
| `--aciklama <metin>` | Sayfa açıklaması (meta etiketi). |
| `--kart <sütun>` | Kartın başlığı olacak sütun. Varsayılan ilk sütun. |
| `--arama <a,b>` | Aranacak sütunlar. Varsayılan yalnızca kart sütunu. |
| `--filtre <a,b>` | Her biri için açılır bir filtre kutusu oluşturur. |
| `--goster <a,b>` | Kartta ek metin olarak gösterilecek sütunlar. |
| `--baglanti <sütun>` | Kart başlığını bağlantıya çevirir. Yalnızca `http` ve `https` adresleri bağlantı olur. |
| `--sayfa <n>` | Her seferde gösterilecek sonuç sayısı. Varsayılan 40. |
| `--alt-baglanti <adres\|metin>` | Başlığın altına bir bağlantı ekler. |

Olmayan bir sütun adı verilirse araç CSV'deki sütunları listeleyerek hata verir.

## GitHub Pages'te yayınlamak

1. Üretilen `docs/` klasörünü repona ekle ve gönder.
2. Repoda **Settings → Pages** bölümüne git.
3. *Source* olarak **Deploy from a branch** seç, branch olarak `main` ve klasör olarak `/docs` ver, kaydet.

Birkaç dakika sonra sayfa `https://KULLANICI.github.io/REPO/` adresinde açılır. Veri değişince aracı yeniden çalıştırıp çıktıyı gönder.

## Nasıl çalışır

- `veri.json` yalnızca aramada, filtrede, kartta ve bağlantıda kullanılan sütunları içerir, geri kalan sütunlar sayfaya girmez.
- Arama, kelimelerin hepsinin geçmesi koşuluyla yapılır. Sorgu ve aranan metin önce sadeleştirilir: büyük harfler küçültülür (`İ` → `i`, `I` → `ı`), sonra `ı ş ğ ü ö ç` harfleri `i s g u o c` olur.
- Sayfa veriyi bir kez indirir ve tarayıcıda arar. Arama mantığı (`src/ara.js`) testlerde de, üretilen sayfada da aynı koddur.

## Güvenlik

Kayıtlardaki metin sayfaya `textContent` ile yazılır, HTML olarak yorumlanmaz. İçinde `<script>` ya da `<img onerror>` bulunan bir kayıt metin olarak görünür, çalışmaz. Bağlantı sütunundaki değerlerden yalnızca `http` ve `https` ile başlayanlar bağlantı olur, `javascript:` adresleri atlanır. Sayfa başlığı ve sütun adları sayfaya kaçırılarak gömülür. Bunlar testlerle denetlenir.

## Sınırlar

- **Veri tarayıcıya inen tek dosyadır.** Büyük veri setlerinde sayfa ilk açılışta yavaşlar. Birkaç yüz bin kayıt ve onlarca megabayt üzerinde bu yöntem uygun değildir. Hayalai'nin arama sayfası (17 binden fazla kayıt, yaklaşık 5 MB) bu yaklaşımla çalışıyor.
- **Aksan duyarsız arama bilerek yapılır.** `ş` araması `s` içeren kayıtları da bulur. Aksanı ayırmak gereken bir veri setinde bu davranış uygun olmayabilir.
- Arama basittir: kelime içinde geçme. Sıralama, bulanık eşleşme, yazım hatası toleransı ve vurgulama yoktur. Filtreler tam eşleşmedir.
- Sonuçlar CSV'deki sırayla gösterilir.
- Sütun değerleri metin olarak ele alınır, sayı ya da tarih sıralaması yoktur.

## Test

```bash
npm test
```

Testler arama mantığını, üreticiyi, komut satırını ve gerçek bir tarayıcıda sayfayı kapsar. Tarayıcı testleri için Playwright kuruluysa çalışır, kurulu değilse atlanır.

## Lisans

MIT, bkz. [LICENSE](LICENSE).
