# MentariMod refactor tahap 2B: shared Gemini helpers
# Jalankan dari root repo MentariMod:
#   powershell -ExecutionPolicy Bypass -File .\refactor-shared-gemini.ps1
# Script ini TIDAK commit dan TIDAK push.

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Test-Path "manifest.json")) {
  throw "manifest.json tidak ditemukan. Letakkan script ini di root repo MentariMod."
}
if (-not (Test-Path "src/shared/config.js")) {
  throw "src/shared/config.js tidak ditemukan. Selesaikan tahap 2A dulu."
}

# Cari git.exe bila belum ada di PATH sesi PowerShell ini.
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  $candidates = @(
    "$env:ProgramFiles\Git\cmd\git.exe",
    "${env:ProgramFiles(x86)}\Git\cmd\git.exe",
    "$env:LOCALAPPDATA\Programs\Git\cmd\git.exe"
  )
  $desktop = Get-ChildItem "$env:LOCALAPPDATA\GitHubDesktop\app-*\resources\app\git\cmd\git.exe" -ErrorAction SilentlyContinue |
    Sort-Object FullName -Descending | Select-Object -First 1
  if ($desktop) { $candidates += $desktop.FullName }
  $found = $candidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
  if (-not $found) {
    throw "Git tidak ditemukan. Install Git for Windows dengan opsi PATH, buka PowerShell baru, lalu jalankan lagi."
  }
  $env:Path = "$(Split-Path $found);$env:Path"
}

$dirty = git status --porcelain | Where-Object { $_ -notmatch "refactor-shared-gemini\.ps1" }
if ($dirty) {
  Write-Host $dirty
  throw "Working tree belum bersih. Commit atau stash perubahanmu dulu, lalu jalankan lagi."
}

function Read-Text($path) {
  return [IO.File]::ReadAllText((Join-Path $PSScriptRoot $path))
}
function Write-Text($path, $text) {
  $full = Join-Path $PSScriptRoot $path
  [IO.Directory]::CreateDirectory((Split-Path $full)) | Out-Null
  [IO.File]::WriteAllText($full, $text, (New-Object Text.UTF8Encoding($false)))
}
function Replace-Required($path, $pattern, $replacement, $expected) {
  $text = Read-Text $path
  $count = [regex]::Matches($text, $pattern).Count
  if ($count -ne $expected) {
    throw "Pola tidak cocok di $path : ditemukan $count, diharapkan $expected. Pattern: $pattern"
  }
  $safe = $replacement -replace '\$(?!\d)', '$$$$'
  Write-Text $path ([regex]::Replace($text, $pattern, $safe))
}

# 1) Layanan Gemini bersama. Here-string single-quoted: backtick dan
#    ${} di dalam template literal JavaScript aman apa adanya.
$geminiJs = @'
(function () {
  window.MentariMod = window.MentariMod || {};
  const config = window.MentariMod.config;

  window.MentariMod.gemini = {
    // API key tersimpan ter-encode base64; kembalikan null bila belum diset.
    // Pesan/UI saat key kosong tetap urusan pemanggil.
    getApiKey() {
      const raw = localStorage.getItem(config.storageKeys.geminiApiKey);
      if (!raw) return null;
      try {
        return atob(raw);
      } catch (error) {
        return raw;
      }
    },

    getModel() {
      const raw =
        localStorage.getItem(config.storageKeys.geminiModel) ||
        config.gemini.defaultModel;
      return raw.replace(/"/g, "");
    },

    updateModelLimit(model, isLimited) {
      try {
        const key = config.storageKeys.geminiModelStats;
        const raw = localStorage.getItem(key);
        const stats = raw ? JSON.parse(raw) : {};
        if (!stats[model]) stats[model] = {};
        stats[model].limited = isLimited ? true : false;
        localStorage.setItem(key, JSON.stringify(stats));
      } catch (error) {}
    },

    updateQuota(headers, options = {}) {
      try {
        const quota = {
          rpm: {
            remaining: parseInt(headers.get("x-ratelimit-remaining-requests")),
            limit: parseInt(headers.get("x-ratelimit-limit-requests")),
          },
          tpm: {
            remaining: parseInt(headers.get("x-ratelimit-remaining-tokens")),
            limit: parseInt(headers.get("x-ratelimit-limit-tokens")),
          },
          updated: Date.now(),
        };
        if (!isNaN(quota.rpm.limit)) {
          localStorage.setItem(
            config.storageKeys.geminiQuota,
            JSON.stringify(quota),
          );
          if (options.dispatchEvent) {
            window.dispatchEvent(
              new CustomEvent("gemini-quota-updated", { detail: quota }),
            );
          }
        }
      } catch (error) {}
    },

    async listModels(apiKey) {
      try {
        const res = await fetch(`${config.urls.geminiModels}?key=${apiKey}`);
        if (!res.ok) return null;
        return res.json();
      } catch (error) {
        return null;
      }
    },
  };
})();
'@
Write-Text "src/shared/gemini.js" ($geminiJs + "`n")

$G = "window.MentariMod.gemini"

# 2) forumAssistant.js
$p = "src/content/mentari/forumAssistant.js"
Replace-Required $p '(?ms)^(\s*)updateModelLimit\(model, isLimited\) \{.*?^\1\},' "`$1updateModelLimit(model, isLimited) { $G.updateModelLimit(model, isLimited); }," 1
Replace-Required $p '(?ms)^(\s*)updateQuota\(headers\) \{.*?^\1\}(,?)' "`$1updateQuota(headers) { $G.updateQuota(headers); }`$2" 1
Replace-Required $p '(?m)^(\s*)const stored = localStorage\.getItem\(Config\.STORAGE_KEYS\.API_KEY\);\r?\n\s*if \(stored\) return atob\(stored\);' "`$1const key = $G.getApiKey();`n`$1if (key) return key;" 1
Replace-Required $p '(?m)^(\s*)let modelRaw = localStorage\.getItem\(window\.MentariMod\.config\.storageKeys\.geminiModel\) \|\| Config\.GEMINI\.MODEL;\r?\n\s*let model = modelRaw\.replace\(/"\/g, ''''\);' "`$1const model = $G.getModel();" 1

# 3) quizHelper.js
$p = "src/content/mentari/quizHelper.js"
Replace-Required $p '(?ms)^(\s*)updateModelLimit\(model, isLimited\) \{.*?^\1\},' "`$1updateModelLimit(model, isLimited) { $G.updateModelLimit(model, isLimited); }," 1
Replace-Required $p '(?ms)^(\s*)updateQuota\(headers\) \{.*?^\1\}(,?)' "`$1updateQuota(headers) { $G.updateQuota(headers); }`$2" 1
Replace-Required $p '(?m)^(\s*)const stored = localStorage\.getItem\(window\.MentariMod\.config\.storageKeys\.geminiApiKey\);\r?\n\s*if \(stored\) return atob\(stored\);' "`$1const key = $G.getApiKey();`n`$1if (key) return key;" 1
Replace-Required $p '(?m)^(\s*)const modelRaw =\r?\n\s*localStorage\.getItem\(window\.MentariMod\.config\.storageKeys\.geminiModel\) \|\| Config\.GEMINI\.MODEL;\r?\n\s*const model = modelRaw\.replace\(/"\/g, ""\);' "`$1const model = $G.getModel();" 1

# 4) panel.js
$p = "src/content/mentari/panel.js"
Replace-Required $p '(?ms)^(\s*)updateQuota\(headers\) \{.*?^\1\}(,?)' "`$1updateQuota(headers) { $G.updateQuota(headers, { dispatchEvent: true }); }`$2" 1
Replace-Required $p '(?ms)^(\s*)getGeminiApiKey\(\) \{.*?^\1\},' "`$1getGeminiApiKey() {`n`$1  const key = $G.getApiKey();`n`$1  if (!key) throw new Error(`"API Key Gemini belum diset`");`n`$1  return key;`n`$1}," 1
Replace-Required $p '(?m)^(\s*)const model = \(\r?\n\s*localStorage\.getItem\(window\.MentariMod\.config\.storageKeys\.geminiModel\) \|\| window\.MentariMod\.config\.gemini\.defaultModel\r?\n\s*\)\.replace\(/"\/g, ""\);' "`$1const model = $G.getModel();" 1
Replace-Required $p '(?ms)^(\s*)async fetchGeminiModels\(apiKey\) \{.*?^\1\}(,?)' "`$1async fetchGeminiModels(apiKey) {`n`$1  return $G.listModels(apiKey);`n`$1}`$2" 1

# 5) apiKeyManager.js: verifikasi key memakai listModels bersama
$p = "src/shared/apiKeyManager.js"
Replace-Required $p '(?m)^(\s*)const res = await fetch\(`\$\{window\.MentariMod\.config\.urls\.geminiModels\}\?key=\$\{apiKey\}`\);\r?\n\s*if \(res\.ok\) return \{ valid: true \};\r?\n\s*const err = await res\.json\(\);\r?\n\s*return \{ valid: false, message: err\.error\?\.message \|\| "API key tidak valid atau expired\." \};' "`$1const data = await $G.listModels(apiKey);`n`$1if (data) return { valid: true };`n`$1return { valid: false, message: `"API key tidak valid atau expired.`" };" 1

# 6) Manifest: gemini.js dimuat setelah config.js pada entry yang memakainya.
#    Pola pertama muncul dua kali (entry panel + web_accessible_resources),
#    dan di kedua tempat gemini.js memang harus disisipkan.
$p = "manifest.json"
Replace-Required $p '"src/shared/config\.js",(\r?\n\s*)"src/shared/apiKeyManager\.js",' "`"src/shared/config.js`",`$1`"src/shared/gemini.js`",`$1`"src/shared/apiKeyManager.js`"," 2
Replace-Required $p '"src/shared/config\.js",(\r?\n\s*)"src/content/mentari/quizHelper\.js"' "`"src/shared/config.js`",`$1`"src/shared/gemini.js`",`$1`"src/content/mentari/quizHelper.js`"" 1
Replace-Required $p '"src/shared/config\.js",(\r?\n\s*)"src/content/mentari/forumAssistant\.js"' "`"src/shared/config.js`",`$1`"src/shared/gemini.js`",`$1`"src/content/mentari/forumAssistant.js`"" 1

# 7) Validasi manifest, path, dan sintaks.
$parsed = (Read-Text "manifest.json") | ConvertFrom-Json
$paths = @()
foreach ($entry in $parsed.content_scripts) { $paths += $entry.js }
foreach ($entry in $parsed.web_accessible_resources) { $paths += $entry.resources }
foreach ($path in ($paths | Sort-Object -Unique)) {
  if (-not (Test-Path $path)) { throw "Path manifest tidak ditemukan: $path" }
}
Write-Host "Manifest dan path file: OK"

$jsFiles = @(
  "src/shared/gemini.js",
  "src/shared/apiKeyManager.js",
  "src/content/mentari/panel.js",
  "src/content/mentari/forumAssistant.js",
  "src/content/mentari/quizHelper.js"
)
foreach ($file in $jsFiles) {
  & node --check $file
  if ($LASTEXITCODE -ne 0) { throw "Sintaks JavaScript bermasalah: $file" }
}
Write-Host "Cek sintaks JavaScript: OK"
Write-Host ""
Write-Host "Perubahan saat ini:"
git status --short
Write-Host ""
Write-Host "Langkah berikutnya:"
Write-Host "1. Reload extension di chrome://extensions/"
Write-Host "2. Tes panel Pengaturan (daftar model + kuota), forum AI, dan quiz AI"
Write-Host "3. Hapus refactor-shared-gemini.ps1 dari folder repo"
Write-Host "4. git add -A"
Write-Host "5. git commit -m `"refactor: extract shared Gemini helpers`""
Write-Host "6. git push origin main"
