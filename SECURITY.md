# Güvenlik Politikası

## Bildirme

Güvenlik açığı bulursanız lütfen herkese açık Issue **açmayın**.
Bunun yerine repo sahibine GitHub üzerinden private security advisory
(**Security** sekmesi → *Report a vulnerability*) ile bildirin.

## Kapsam notları

- PyOtoBaşlat komutları `execFile` ile kabuk yorumlaması olmadan çalıştırır.
- Paketler yalnızca projenin `.venv` ortamına kurulur; global Python'a dokunulmaz.
- Bilinmeyen importlar PyPI'a gönderilmez; yalnızca açık eşleştirme listesindeki paketler kurulur.
- Özel pip kaynağı (`pyotobaslat.ozelPipKaynagi`) yalnızca `http`/`https` URL kabul eder.
