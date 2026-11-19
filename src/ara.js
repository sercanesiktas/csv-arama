// Arama mantığı. Hem testlerde hem üretilen sayfada kullanılır (sayfaya satır içi gömülür, bu yüzden
// yalnızca tarayıcıda da çalışan, dışarıya bağımlılığı olmayan kod içerir).

/** Türkçe harfleri sadeleştirir ki "isim" sorgusu "İsim" ile de eşleşsin. */
export function duzle(s) {
  return String(s)
    .replace(/İ/g, 'i').replace(/I/g, 'ı')
    .toLowerCase()
    .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g')
    .replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');
}

/** Her satıra aranacak sütunların birleşik, düzleştirilmiş metnini ekler. */
export function hazirla(satirlar, aramaSutunlari) {
  return satirlar.map((satir) => ({
    satir,
    _ara: duzle(aramaSutunlari.map((s) => satir[s] ?? '').join(' ')),
  }));
}

/**
 * @param indeks hazirla() çıktısı
 * @param sorgu boşlukla ayrılmış kelimeler, hepsi geçmeli
 * @param filtreler { sutun: deger } ; boş değer filtre uygulamaz
 */
export function ara(indeks, sorgu, filtreler = {}) {
  const kelimeler = duzle(sorgu.trim()).split(/\s+/).filter(Boolean);
  const aktif = Object.entries(filtreler).filter(([, v]) => v !== '' && v != null);
  return indeks
    .filter((x) => aktif.every(([sutun, deger]) => x.satir[sutun] === deger) && kelimeler.every((k) => x._ara.includes(k)))
    .map((x) => x.satir);
}
