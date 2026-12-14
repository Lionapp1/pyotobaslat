# Katkıda Bulunma

PyOtoBaşlat'a katkılarınızı bekliyoruz! 🦁

## Başlangıç

```bash
git clone https://github.com/Lionapp1/pyotobaslat.git
cd pyotobaslat
npm ci
npm test        # derleme + birim testler
```

Geliştirme sırasında F5 (Extension Development Host) ile eklentiyi deneyebilirsiniz.

## Katkı süreci

1. Bir [Issue](https://github.com/Lionapp1/pyotobaslat/issues) açın ya da mevcut bir sorunu seçin.
2. `main` üzerinden bir dal (`feature/...` veya `fix/...`) oluşturun.
3. Değişikliğinizi küçük, odaklı commit'lerle yapın.
4. `npm test` geçiyor olmalı.
5. Gerekirse `README.md` ve `CHANGELOG.md` güncelleyin; yeni komut/ayar varsa `package.json`'a ekleyin.
6. Pull Request açın — kontrol listesi sizi yönlendirecektir.

## Önemli kurallar

- Paket kurulumu yalnızca projenin `.venv` ortamına yapılır; global Python'a asla dokunulmaz.
- Bilinmeyen importlar PyPI'a gönderilmez; yalnızca `src/packageMap.ts` içindeki güvenli eşleşmeler kurulur.
- Komutlar `execFile` ile (kabuk yorumlaması olmadan) çalıştırılır.
- Sürüm numarasını elle artırmayın; CI, `main` birleştirmesinde patch sürümünü otomatik artırır.

## Hata bildirme

[Issue şablonunu](https://github.com/Lionapp1/pyotobaslat/issues/new/choose) kullanarak Python/VS Code sürümünüzü ve terminal çıktısını ekleyin.
