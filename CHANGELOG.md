# Changelog

## [Unreleased]

### Büyüme / ilk kullanım deneyimi
- VS Code başlangıç turu (walkthrough) eklendi: ilk kurulumda karşılama ekranında adım adım hazırlama, Project Doctor, sağlık raporu ve ayarlar anlatılıyor.
- README'ye hareketli demo GIF'i eklendi; `docs/PAYLASIM.md` içine platformlara hazır paylaşım metinleri kondu.

### İsim değişikliği
- Görünen ad `PyOto` olarak kısaltıldı (eski adıyla PyOtoBaşlat). Eklenti kimliği (`Lionapp1.pyotobaslat`), komut/ayar anahtarları ve repo adı değişmedi: kurulum sayacı korunur, kullanıcılar güncellemeyi otomatik alır. Komut başlıkları, çıktı kanalı, terminal ve rapor başlıkları da yeni adı kullanıyor.

### Otomatik güncelleme
- CI artık yeni sürümü Marketplace'e de otomatik yayınlıyor (OIDC Trusted Publishing veya `VSCE_PAT`); yapılandırma yoksa iş yeşil şekilde atlanıyor. Aynı akış Open VSX için de `OVSX_PAT` varsa çalışıyor. Böylece kullanıcıların VS Code'u yeni sürümü kendiliğinden güncelliyor.

### Düzeltmeler (ikinci tur denetim)
- Ortam temizliği artık önbellek klasörlerini dosya sistemi taramasıyla gerçekten buluyor (`.venv` hariç, çift sayım yok).
- `requirements.txt`'e eklenen paketler kurulu sürümle sabitleniyor (`paket==x.y.z`).
- Durum çubuğu taraması yalnızca Python dosyası kaydedildiğinde tetikleniyor.
- CI Release notuna kurulum/başlangıç bölümü eklendi; Dependabot ve CODEOWNERS tanımlandı.
- Marketplace yayın akışına tokensuz OIDC (Trusted Publishing) yöntemi seçeneği eklendi.

### Düzeltmeler (bağlantı denetimi)
- AST analizi (`inspectProjectWithPython`) artık gerçekten kullanılıyor: venv hazır olduktan sonra Project Doctor, sağlık raporu, eksik paket onarımı ve hazırlama adımı AST sonucunu kullanıyor; AST çalışmazsa regex analizine düşülüyor.
- Uygulama nesnesi adı (`appName`) çalıştırma komutuna geçiriliyor: `application = FastAPI()` artık `uvicorn main:application` olarak başlıyor; geçersiz adlar yoksayılıyor.
- `pyproject.toml` kurulumu: `requirements.txt` yoksa ve dosya `[project]`/Poetry içeriyorsa `pip install -e .` deneniyor (başarısızsa hazırlama durmuyor, uyarı loglanıyor).
- Giriş dosyası seçimi iyileştirildi: aktif editör dosyası (script modunda), framework dosyası alt klasörlerde de bulunur; alt klasör modül yolu noktalı biçime çevrilir (`api/main.py` → `api.main:app`).
- Bağımsız komutlar (test, kalite, güvenlik, güvenli düzeltme, eksik paket) `.venv` yoksa ayara göre önce sanal ortamı hazırlıyor.
- Sağlık raporunda test dosyaları `tests/` klasörü ve `*_test.py` desenleriyle de sayılıyor.
- Performans analizi: framework projelerinde uyarı soruyor, ilerleme bildirimi gösteriyor ve doğru giriş dosyasını profilliyor.

### Görünürlük / yayınlama
- Düzeltme: `package.json` içindeki `homepage` Marketplace adresiydi; Marketplace bunu reddediyor ("already in use by another publisher"). Kendi repo adresiyle değiştirildi. Türkçe karakterli anahtar kelimeler ASCII yapıldı.
- README yenilendi: hero + "Nasıl çalışır?" tanıtım görselleri, Marketplace rozetleri (sürüm/indirme/puan), hızlı başlangıç, VSIX kurulumu (Cursor/VSCodium), SSS ve kısa İngilizce özet.
- `package.json`: genişletilmiş arama anahtar kelimeleri, `homepage`/`bugs` alanları ve koyu `galleryBanner`.
- GitHub repo açıklaması ve topic'leri dolduruldu (arama görünürlüğü).
- Manuel yayın akışları eklendi: `.github/workflows/publish-marketplace.yml` (VSCE_PAT) ve `publish-openvsx.yml` (OVSX_PAT).
- `CONTRIBUTING.md` ve `SECURITY.md` eklendi; sahip için yayınlama kontrol listesi: `docs/YAYINLAMA.md`.

### Düzeltmeler
- Kullanılmayan 1300 satırlık eski `extension.ts` kaldırıldı; tek extension giriş noktası kaldı.
- `collectPythonFiles` artık atlanan dizinlerde `break` yerine `continue` kullanıyor; tarama yarım kalmıyor.
- `python -m flake8 check .` / `python -m pylint check .` hataları düzeltildi; araca özgü doğru argümanlar kullanılıyor.
- Güvenlik taraması `pip-audit` ve testler `pytest` eksikse otomatik kuruluyor.
- cProfile ayrıştırıcısı beşinci sütunu doğru işliyor; webview verileri HTML/script enjeksiyonuna karşı kaçılıyor.
- Eksik paket onarımı yalnızca eşleştirme listesindeki paketleri kuruyor; bilinmeyen modüller PyPI'a gönderilmiyor.
- Sanal ortam yoksa global Python'a paket kurulması engellendi.

### Düzeltmeler (ikinci tur)
- Import taraması `import a, b as c` ve `from x import y` biçimlerini doğru işliyor; göreli importlar atlanıyor.
- FastAPI/Flask başlatma komutu artık dosya adından modül üretiyor (`api.py` → `api:app`, `--app app`).
- FastAPI giriş dosyası içerikten algılanıyor; dosya listesi deterministik sıralanıyor.
- Kaydedilmemiş Python dosyaları varken otomatik düzeltme kullanıcıya soruluyor; istenirse dosyalar kaydedilip düzeltme yapılıyor.
- Durum çubuğu taraması 400 ms geciktiriliyor; her tuş vuruşunda tüm proje taranmıyor.

### Değişiklikler
- Tüm komutlar `execFile` ile kabuk yorumlaması olmadan çalıştırılıyor; özel pip kaynağı http/https ile sınırlanıyor.
- VS Code varsayılanlarıyla çakışan `F5`, `Ctrl+Shift+S/T/H/F5` kısayolları kaldırıldı; `Ctrl+Alt+R` ve `Ctrl+Alt+D` eklendi.
- `.gitignore` ve Python yorumlayıcısı güncellemeleri ayarla kontrol ediliyor ve çıktı panelinde loglanıyor.
- Hata istatistikleri komutu artık gerçek istatistik panelini açıyor; Project Doctor ayrı bir komut.
- Görsel sağlık raporu ve .env şablon sihirbazı etkin implementasyona taşındı.
- CI: testler sürüm artışından önce çalışıyor, release job yalnızca doğrulama sonrası tetikleniyor; VSIX test dosyaları içermediği de doğrulanıyor.
- Birim testler eklendi (`npm test`).

## [1.3.2] - 2026-08-09
### Eklenenler
- ⚡ Görsel performans raporu (Webview panel)
- 🌍 .env sihirbazı (ortam değişkeni tarama)
- 🔒 Güvenlik açığı taraması (pip-audit)
- 📝 Otomatik .gitignore oluşturma
- 🖥️ Terminal yeniden kullanım desteği

### Düzeltmeler
- JSON anahtarlarındaki boşluk hataları giderildi
- Paket taraması artık alt klasörleri de tarıyor (asenkron)
- Ctrl+Shift+P kısayol çakışması giderildi

### Genişletilen Hata Sözlüğü
- RecursionError, MemoryError, UnicodeDecodeError, TimeoutError eklendi

## [1.2.1] - 2026-08-01
- İlk kararlı sürüm
