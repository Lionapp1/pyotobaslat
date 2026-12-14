<div align="center">

# PyOto — Türkçe Python Sihirbazı

<img src="https://raw.githubusercontent.com/Lionapp1/pyotobaslat/main/docs/hero.png" alt="PyOto: VS Code'ta tek tuşla kur, çalıştır, düzelt" width="860">

**VS Code için Türkçe, otomatik ve güvenli Python proje yardımcısı.**

**(Eski adıyla PyOtoBaşlat — aynı eklenti, sadece adı kısaldı. Kuruluysa güncelleme otomatik gelir.)**

PyOto; `.venv` oluşturma, bağımlılık onarımı, Project Doctor, güvenlik taraması, test ve kod kalitesi kontrollerini tek akışta birleştirir.

[![Marketplace](https://img.shields.io/visual-studio-marketplace/v/Lionapp1.pyotobaslat?label=Marketplace&logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=Lionapp1.pyotobaslat)
[![İndirme](https://img.shields.io/visual-studio-marketplace/i/Lionapp1.pyotobaslat?label=İndirme)](https://marketplace.visualstudio.com/items?itemName=Lionapp1.pyotobaslat)
[![Puan](https://img.shields.io/visual-studio-marketplace/r/Lionapp1.pyotobaslat?label=Puan)](https://marketplace.visualstudio.com/items?itemName=Lionapp1.pyotobaslat)
[![VS Code](https://img.shields.io/badge/VS%20Code-1.85%2B-007ACC?logo=visualstudiocode&logoColor=white)](https://code.visualstudio.com/)
[![Python](https://img.shields.io/badge/Python-3.7%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![CI](https://github.com/Lionapp1/pyotobaslat/actions/workflows/ci.yml/badge.svg)](https://github.com/Lionapp1/pyotobaslat/actions/workflows/ci.yml)
[![Lisans: MIT](https://img.shields.io/badge/license-MIT-111827.svg)](LICENSE)

[Marketplace'ten Kur](https://marketplace.visualstudio.com/items?itemName=Lionapp1.pyotobaslat) · [VSIX İndir](https://github.com/Lionapp1/pyotobaslat/releases/latest) · [Hata Bildir](https://github.com/Lionapp1/pyotobaslat/issues)

</div>

## Hızlı başlangıç (30 saniye)

1. Eklentiyi kurun: [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=Lionapp1.pyotobaslat) sayfasından **Install** veya VS Code'da **Extensions** panelinde `PyOto` araması (eski adı `PyOtoBaşlat` ile de bulunur).
2. Python proje klasörünüzü açın ve bir `.py` dosyası açın.
3. **`Ctrl+Alt+R`** tuşlarına basın. Gerisi otomatik: `.venv` kurulur, bağımlılıklar yüklenir, proje çalışır.

<img src="https://raw.githubusercontent.com/Lionapp1/pyotobaslat/main/docs/nasil-calisir.png" alt="PyOto nasıl çalışır: Ctrl+Alt+R → .venv ve bağımlılıklar → eksik paket onarımı → proje çalışır" width="860">

Gerçek bir projede çalıştırılmış akışın terminal çıktısı (özet):

<img src="https://raw.githubusercontent.com/Lionapp1/pyotobaslat/main/docs/demo-terminal.png" alt="PyOto gerçek çalıştırma özeti: .venv oluşturma, AST analizi, eksik paket kurulumu ve uvicorn başlatma komutu" width="860">

Akışın hareketli özeti:

<img src="https://raw.githubusercontent.com/Lionapp1/pyotobaslat/main/docs/demo.gif" alt="PyOto akış özeti: Ctrl+Alt+R, hazırlık adımları ve proje çalışıyor" width="860">

## Özellikler

| Özellik | Ne yapar? |
| --- | --- |
| **Projeyi Hazırla ve Çalıştır** | `.venv` oluşturur, pip araçlarını günceller, `requirements.txt` kurar (yoksa `pyproject.toml` paketini `pip install -e .` ile kurar), eksik importları doğrular, güvenli düzeltmeleri uygular ve projeyi başlatır. Giriş dosyası kökte, alt klasörde veya açık editörde olabilir. |
| **Project Doctor** | Python dosyalarını, framework'ü, manifestleri, importları, ortam değişkenlerini ve temel proje risklerini Markdown raporu olarak açar; analiz gerçek Python AST'si ile yapılır (yorum ve string içindeki sahte importlar sayılmaz). |
| **Proje Sağlık Raporu** | Python sürümü, sanal ortam, paketler, güncellik, testler ve `.env` durumunu görsel panelde gösterir. |
| **Eksik Paket Onarımı** | Gerçek `.venv` Python'u ile `importlib.util.find_spec` kontrolü yapar; yalnızca bilinen paket eşleşmelerini kurar. |
| **Python Kodunu Güvenli Düzelt** | Ruff ile güvenli otomatik düzeltmeleri uygular, ardından `compileall` ile syntax kontrolü yapar. |
| **Kurulum Hatası Onarımı** | Eksik modül veya derleme aracı hatalarında güvenli eşleşme varsa paketi kurar ya da pip araçlarını güncelleyip tekrar dener. |
| **Güvenlik Taraması** | `pip-audit` ile bağımlılık güvenlik kontrolleri yapar. |
| **Test Çalıştırıcı** | Projenin `.venv` Python'u üzerinden pytest veya unittest çalıştırır. |
| **Kod Kalitesi** | Ruff, Flake8 veya Pylint ile kod kalitesini kontrol eder (araca göre doğru komut kullanılır). |
| **Performans Analizi** | cProfile verisini sıralanabilir görsel rapora dönüştürür. |
| **Hata İstatistikleri** | Oluşan hataları yerel olarak kaydeder ve görsel panelde özetler. |
| **Framework Algılama** | Django, Flask, FastAPI ve Streamlit projelerini algılar. |

## Kurulum

### VS Code (Marketplace)

1. [Marketplace sayfasını](https://marketplace.visualstudio.com/items?itemName=Lionapp1.pyotobaslat) açın ve **Install**'a tıklayın, ya da
2. VS Code'da **Extensions** panelini açın, `PyOto` aratın ve kurun.
3. Bir Python proje klasörü açın.
4. Python dosyası açıkken **Ctrl+Alt+R** ile hazırlama ve çalıştırmayı başlatın.

### VSIX ile (Cursor, VSCodium ve diğer VS Code uyumlu editörler)

1. [Son sürümün](https://github.com/Lionapp1/pyotobaslat/releases/latest) sayfasından `.vsix` dosyasını indirin.
2. Editörünüzde **Extensions** panelindeki `...` menüsünden **Install from VSIX...** seçeneğini kullanın.

## Komutlar

Komut Paleti (`Ctrl+Shift+P`) üzerinden erişilebilir:

| Komut | Kısayol |
| --- | --- |
| `PyOto: Projeyi Hazırla ve Çalıştır` | **Ctrl+Alt+R** |
| `PyOto: Python Kodunu Güvenli Düzelt` | — |
| `PyOto: Project Doctor Raporu` | **Ctrl+Alt+D** |
| `PyOto: Proje Sağlık Raporu (Görsel)` | — |
| `PyOto: Eksik Paketleri Kur` | — |
| `PyOto: Güvenlik Açığı Tara` | — |
| `PyOto: Testleri Çalıştır` | — |
| `PyOto: Kod Kalitesi Kontrolü` | — |
| `PyOto: Performans Analizi` | — |
| `PyOto: Hata İstatistikleri` | — |
| `PyOto: Ortamı Temizle` | — |
| `PyOto: Ayarları Aç` | — |

Komutlardaki görseller emoji değil, VS Code'un yerleşik **Codicon** ikonlarıdır. Kısayollar VS Code varsayılanlarıyla çakışmayacak şekilde seçilmiştir.

## Güvenli otomatik düzeltme

PyOto her Python dosyasını rastgele değiştirmez:

1. Proje ve `.venv` hazırlanır; pip, setuptools ve wheel güncellenir.
2. Importlar gerçek sanal ortam Python'u ile doğrulanır.
3. Yalnızca açık eşleştirme listesindeki paketler kurulur.
4. Ruff `--fix` ile güvenli düzeltmeler uygulanır.
5. `python -m compileall` ile syntax tekrar doğrulanır.
6. Bir kurulum hatası oluşursa güvenli eşleşme varsa onarım yapılıp işlem tekrarlanır.
7. Kaydedilmemiş Python dosyaları varsa düzeltme öncesi sorulur; dosyalar kaydedilip devam edilebilir.

Proje içindeki yerel modüller PyPI'a gönderilmez. Tüm süreçler `execFile` ile, kabuk yorumlaması olmadan çalıştırılır. FastAPI ve Flask için modül adı giriş dosyasından türetilir (`api.py` → `api:app`).

## Bağımlılık ve `.venv` davranışı

PyOto kurulum, test, kalite ve güvenlik araçlarını **yalnızca projenin sanal ortamında** çalıştırır. `.venv` yoksa oluşturur; `venvOtomatikOlustur` ayarı kapatılmışsa mevcut sanal ortam zorunludur ve global Python'a paket kurulmaz.

`requirements.txt` varsa kurulur; ardından kaynak koddaki bilinen üçüncü taraf importları gerçek ortamda kontrol edilir. Eksik paketler yalnızca bu `.venv` içine kurulur ve isteğe bağlı olarak `requirements.txt`'e eklenir.

`.gitignore` ve VS Code Python yorumlayıcısı ayarları, ilgili ayarlar açıksa güncellenir; her iki davranış da **PyOto Ayarları** üzerinden kapatılabilir.

## SSS

**Global Python'ıma paket kurulur mu?**
Hayır. Her şey projenin `.venv` klasörüne kurulur. Sanal ortam yoksa ve otomatik oluşturma kapalıysa işlem durur; global Python kullanılmaz.

**Hangi framework'ler destekleniyor?**
Django, Flask, FastAPI ve Streamlit projeleri otomatik algılanır; düz Python script'leri de desteklenir.

**İnternet gerekli mi?**
Yalnızca eksik paketlerin PyPI'dan indirilmesi gerektiğinde.

**Eklenti kendini otomatik günceller mi?**
Evet. Eklentiyi Marketplace'ten kurduysanız ve VS Code'un `extensions.autoUpdate` ayarı açıksa (varsayılan açık), yeni sürüm Marketplace'e yayınlandığında VS Code güncellemeyi kendiliğinden indirir — sizin bir şey yapmanız gerekmez. Yeni sürümler otomatik olarak Marketplace'e de yayınlanır. VSIX ile kurduysanız güncellemeyi [son sürüm](https://github.com/Lionapp1/pyotobaslat/releases/latest) sayfasındaki yeni VSIX'i kurarak yaparsınız.

**Çalıştırma modu nasıl belirleniyor?**
`pyotobaslat.calistirmaModu` ayarı `otomatik` ise framework projeden algılanır; dilerseniz `django`, `flask`, `fastapi`, `streamlit` veya `script` olarak sabit mod seçebilirsiniz.

## English (short)

PyOto (formerly PyOtoBaşlat) is a Turkish Python assistant for VS Code: press `Ctrl+Alt+R` and it creates the `.venv`, installs `requirements.txt`, repairs missing imports (safe package mapping only), applies Ruff safe fixes, then runs your Django / Flask / FastAPI / Streamlit / script project. It also ships a Project Doctor report, health dashboard, `pip-audit` security scan, test runner and code-quality checks. Everything runs inside the project virtualenv — never the global Python.

## Geliştirme

```bash
npm ci
npm test        # TypeScript derleme + birim testler
npm run vsix    # Testleri paket dışında bırakıp VSIX oluşturur
```

CI, PR'larda derleme ve testleri çalıştırır; `main` üzerine gönderimde testler geçtikten sonra patch sürümü artırılır, VSIX paketlenir, doğrulanır ve aynı sürümle Release oluşturulur. Katkı için bkz. [CONTRIBUTING.md](CONTRIBUTING.md).

## Gereksinimler

- VS Code `1.85+`
- Python `3.7+`
- İnternet bağlantısı, eksik Python paketlerinin PyPI'dan kurulması gerektiğinde

## Lisans

MIT License. Ayrıntılar için [LICENSE](LICENSE) dosyasına bakın.

## Destek ve katkı

- 🐛 Hata bildirme / öneri: [Issues](https://github.com/Lionapp1/pyotobaslat/issues)
- ⭐ İşine yaradıysa GitHub'da yıldız bırakmak projeyi öne çıkarır.
- Kaynak kodu ve geliştirme süreci: [GitHub deposu](https://github.com/Lionapp1/pyotobaslat)
