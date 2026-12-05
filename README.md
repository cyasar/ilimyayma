# Yapay Zekâ ve İlahiyat — Geleceğin İlim Yolculuğu

İlahiyat fakültesi öğrencileri için hazırlanmış **etkileşimli seminer sunumu**, **prompt yazma atölyesi** ve **YZ simülasyonu**.
İlim Yayma Cemiyeti · Çanakkale Şubesi

Saf HTML, CSS ve JavaScript ile yazılmıştır. Kurulum, sunucu veya derleme gerektirmez.

## Sayfalar

| Sayfa | İçerik |
|---|---|
| [`index.html`](index.html) | 71 slaytlık sunum: YZ temelleri, LLM'ler, modeller, prompt mühendisliği, ajanlar, RAG ve fine-tuning, kendi asistanını kurma, eğitim ve araştırmada kullanım, etik, meslek |
| [`atolye.html`](atolye.html) | **Prompt Atölyesi.** Öğrenciler 8 görevi çözer, sistem her prompt'u o göreve özel ölçütlerle kontrol eder. Puan, yıldız, ipucu, örnek çözüm ve katılım belgesi verir |
| [`simulasyon.html`](simulasyon.html) | **YZ Simülasyonu.** 7 istasyon: asistanın parçaları, bir PDF'in yolculuğu (parçalama → vektör → arama → cevap), bilginin anatomisi, RAG ile fine-tuning karşılaştırması, yapay nöron, gradyan inişi ve k-NN, mini dil modeli |

## Sunum kısayolları

| Tuş | İşlev |
|---|---|
| `→` `Boşluk` `PageDown` | Sonraki slayt |
| `←` `PageUp` | Önceki slayt |
| `Home` / `End` | İlk / son slayt |
| `T` veya `☰` | İçindekiler: slayt adıyla ara ve git |
| Numara + `Enter` | O slayta git (ör. `2` `5` `Enter`); sağ alttaki kutuya da yazılabilir |
| `F` | Tam ekran |
| `O` | Genel bakış (tüm slaytlar) |
| `N` | Konuşmacı notları |
| `?` | Yardım |

Doğrudan bağlantılar: `#12` (slayt numarası), `#bolum-1` … `#bolum-9` (bölüm kapakları), `#gundem`, `#atolye`, `#simulasyon`, `#sinav`, `#sorular`. İsimli bağlantılar slayt eklense de bozulmaz. Gündem slaytındaki kartlar tıklanınca ilgili bölüme gider.

Sunum son açık kalan slaytı hatırlar; yeniden açıldığında “Kaldığınız yerden devam” seçeneği sunar. Kapakta sitenin, atölye ve simülasyon slaytlarında ise o sayfaların QR kodu vardır (`qr/` klasörü). Sunum kumandaları desteklenir.

## Yayınlama (GitHub Pages)

1. Dosyaları deponun kök dizinine yükleyin.
2. **Settings → Pages → Build and deployment** bölümünde *Deploy from a branch* seçin, dal olarak `main` ve klasör olarak `/ (root)` belirleyin.
3. Birkaç dakika sonra sunum `https://<kullanıcı-adı>.github.io/<depo-adı>/` adresinde yayında olur. Atölye ve simülasyon slaytları öğrencilerin açacağı tam adresi kendiliğinden gösterir.

Yerelde denemek için `index.html` dosyasını tarayıcıda açmanız yeterlidir.

## Notlar

- **Atölyenin kontrolü** anahtar kelime ve yapı denetimine dayanır. Gerçek bir YZ'ye bağlanmaz, bu yüzden API anahtarı gerektirmez ve öğrenci verisi hiçbir yere gönderilmez. İlerleme yalnızca öğrencinin tarayıcısında (`localStorage`) tutulur.
- **Simülasyondaki** parçalama, vektör benzerliği, gradyan inişi, k-NN ve dil modeli hesapları gerçekten yapılır, ama eğitim amacıyla küçük ölçekte. Örnek belgeler ve cevaplar temsilîdir.
- Model adları ve fiyatlar hızla değişir. Sunum, kalıcı olsun diye model ailelerini ve kavramları öne çıkarır.

## Lisans

Apache License 2.0. Ayrıntılar için [LICENSE](LICENSE) dosyasına bakın.
