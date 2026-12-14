# Yayınlama ve görünürlük kontrol listesi (repo sahibi için)

Bu dosya, eklentinin daha görünür olması için yapılanların kalan
manuel adımlarını ve gelecek yayın akışını özetler. Token'lar **asla**
sohbete ya da koda yazılmaz; yalnızca GitHub Secrets'a eklenir.

## ✅ Otomatik yapılanlar (repoda)

- GitHub repo açıklaması, Marketplace ana sayfa linki ve 18 topic (arama görünürlüğü)
- README: hero görseli, Marketplace rozetleri (sürüm/indirme/puan), VSIX kurulumu, SSS, kısa İngilizce özet
- `package.json`: genişletilmiş Marketplace anahtar kelimeleri, `homepage`, `bugs`, `galleryBanner`
- Tanıtım görselleri: `docs/hero.png`, `docs/nasil-calisir.png`, `docs/social-preview.png`
- Manuel yayın akışları: Actions → **Marketplace'te Yayınla** / **Open VSX'te Yayınla**

## 🔧 Bir kez yapılacak manuel adımlar

### 1. Sosyal önizleme görseli (15 saniye)

GitHub'ın bu ayarı API ile değiştirilemez; web arayüzünden yüklenir:

1. Repoda **Settings → General → Social preview → Edit → Upload an image**
2. `docs/social-preview.png` dosyasını seçin (1280×640).

Kontrol: `gh repo view Lionapp1/pyotobaslat --json usesCustomOpenGraphImage,openGraphImageUrl`

### 2. Otomatik yayın kurulumu (bir kez) — kullanıcılar kendiliğinden güncellensin

Yeni sürümler CI'da otomatik Marketplace'e yayınlanırsa, kullanıcıların
VS Code'u eklentiyi kendiliğinden günceller (`extensions.autoUpdate` varsayılanı açık).
Bunun için **bir kez** şunlardan birini yapın:

**Seçenek 1 — OIDC / Trusted Publishing (önerilen, token saklanmaz):**
1. Marketplace yayıncı sayfasında **Lionapp1 → Trusted Publishing** politikası oluşturun:
   repository `Lionapp1/pyotobaslat`, workflow file **`ci.yml`**, environment boş.
2. GitHub repo **Settings → Secrets and variables → Actions → Variables** altına
   `MARKETPLACE_OIDC_ENABLED` = `true` ekleyin.

**Seçenek 2 — PAT:** `VSCE_PAT` secret'ını eklemek yeterlidir (aşağıdaki adım 3'teki gibi).
Otomatik iş, secret varsa kendiliğinden devreye girer.

Kurulum yoksa otomatik işler yeşil şekilde "yapılandırılmadı" notuyla atlanır;
sürüm yine de GitHub Release olarak çıkar. Open VSX tarafı da `OVSX_PAT`
varsa aynı şekilde otomatik yayınlanır.

### 3. Marketplace güncellemesi (manuel yol)

Yeni README/anahtar kelimeler, yeni VSIX yayınlanana kadar Marketplace'te görünmez.

Seçenek A — Actions (önerilen): Repo **Settings → Secrets and variables → Actions** altına
`VSCE_PAT` ekleyin (Marketplace > Lionapp1 > pyotobaslat > Manage > Personal Access Token),
ardından **Actions → Marketplace'te Yayınla → Run workflow** (yöntem: `pat`).
Alternatif olarak yayıncı sayfasında **Trusted Publishing** politikası oluşturup
(repo `Lionapp1/pyotobaslat`, workflow `publish-marketplace.yml`) yöntemi `oidc`
seçebilirsiniz; token gerekmez.

Seçenek B — Yerel: `npx @vscode/vsce publish`

> ⚠️ `package.json` içindeki `homepage` **Marketplace adresi olamaz**
> ("Homepage URL ... is already in use by another publisher" hatası verir).
> Kendi GitHub repo adresi kullanılmalıdır. GitHub About bölümündeki
> "website" alanı Marketplace adresi olarak kalabilir; sorun yalnızca VSIX içindeki alandır.

### 4. Open VSX (Cursor / VSCodium / Windsurf kullanıcıları)

Bu editörler Microsoft Marketplace'ini kullanamaz. [open-vsx.org](https://open-vsx.org/user-settings/tokens)
adresinden token alıp `OVSX_PAT` secret'ına ekleyin, ardından
**Actions → Open VSX'te Yayınla → Run workflow** çalıştırın.

### 5. Gerçek ekran görüntüleri (önerilir)

Gerçek kullanım ekran görüntüleri (Komut Paleti, sağlık raporu paneli) dönüşümü
en çok artıran içeriktir. VS Code'da F5 ile Extension Development Host açıp
ekran görüntüsü alın, `docs/` altına ekleyip README'deki tanıtım görsellerinin yanına koyun.

## 📈 Sonraki büyüme adımları (sırayla)

1. Marketplace'te 1 puan var: memnun kullanıcılardan puan istemek sıralamayı doğrudan etkiler.
2. GitHub'da yıldız istemek (README altında hazır).
3. Türkçe Python topluluklarında (Discord/Reddit/Discord sunucuları) paylaşım — tanıtım görseli hazır.
