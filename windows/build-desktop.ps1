$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$WinDir = $PSScriptRoot
$DistDir = Join-Path $Root "dist"
$ZipPath = Join-Path $WinDir "dist.zip"
$IconPath = Join-Path $WinDir "app.ico"
$CsPath = Join-Path $WinDir "GstFilingStudio.cs"
$ExePath = Join-Path $Root "GstStudioApp.exe"

# 1. Build latest web bundle
Write-Host "Building production web bundle..." -ForegroundColor Cyan
if (Test-Path "$env:LOCALAPPDATA\Programs\node22\node-v22.24.0-win-x64\node.exe") {
    $env:PATH = "$env:LOCALAPPDATA\Programs\node22\node-v22.24.0-win-x64;$env:PATH"
}
Push-Location $Root
try {
    npm run build
    if ($LASTEXITCODE -ne 0) { throw "npm run build failed." }
} finally {
    Pop-Location
}

# 2. Pack dist/ into temporary zip to embed straight inside the single-file .exe!
Write-Host "Packing dist/ into self-contained resource..." -ForegroundColor Cyan
if (Test-Path $ZipPath) { Remove-Item $ZipPath -Force }
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($DistDir, $ZipPath, [System.IO.Compression.CompressionLevel]::Optimal, $false)

# 3. Generate crisp multi-size ICO icon (Indigo -> Violet rounded badge with white "GS")
Write-Host "Generating app icon..." -ForegroundColor Cyan
Add-Type -AssemblyName System.Drawing

function New-IconPngBytes([int]$size) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $g.Clear([System.Drawing.Color]::Transparent)

    $pad = [Math]::Max(1, [int]($size * 0.04))
    $dim = $size - ($pad * 2)
    $radius = [int]($size * 0.24)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $radius * 2
    $path.AddArc($pad, $pad, $d, $d, 180, 90)
    $path.AddArc($pad + $dim - $d, $pad, $d, $d, 270, 90)
    $path.AddArc($pad + $dim - $d, $pad + $dim - $d, $d, $d, 0, 90)
    $path.AddArc($pad, $pad + $dim - $d, $d, $d, 90, 90)
    $path.CloseFigure()

    $rect = New-Object System.Drawing.Rectangle($pad, $pad, $dim, $dim)
    $c1 = [System.Drawing.Color]::FromArgb(255, 79, 70, 229)   # indigo-600
    $c2 = [System.Drawing.Color]::FromArgb(255, 124, 58, 237)  # violet-600
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $c1, $c2, 45)
    $g.FillPath($brush, $path)

    $dotBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 52, 211, 153))
    $g.FillEllipse($dotBrush, [float]($size * 0.68), [float]($size * 0.18), [float]($size * 0.13), [float]($size * 0.13))

    $fontSize = [float]($size * 0.42)
    $font = New-Object System.Drawing.Font("Segoe UI", $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString("GS", $font, [System.Drawing.Brushes]::White, (New-Object System.Drawing.RectangleF(0, ($size * 0.02), $size, $size)), $sf)

    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $bytes = $ms.ToArray()

    $ms.Dispose(); $dotBrush.Dispose(); $font.Dispose(); $brush.Dispose(); $path.Dispose(); $g.Dispose(); $bmp.Dispose()
    return ,$bytes
}

$sizes = @(16, 32, 48, 256)
$pngList = @()
foreach ($s in $sizes) { $pngList += ,(New-IconPngBytes $s) }

$fs = [System.IO.File]::Create($IconPath)
$bw = New-Object System.IO.BinaryWriter($fs)
$bw.Write([uint16]0)
$bw.Write([uint16]1)
$bw.Write([uint16]$sizes.Count)

$offset = 6 + (16 * $sizes.Count)
for ($i = 0; $i -lt $sizes.Count; $i++) {
    $sz = $sizes[$i]
    $dimByte = if ($sz -ge 256) { [byte]0 } else { [byte]$sz }
    $len = [uint32]$pngList[$i].Length
    $bw.Write($dimByte)
    $bw.Write($dimByte)
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([uint16]1)
    $bw.Write([uint16]32)
    $bw.Write($len)
    $bw.Write([uint32]$offset)
    $offset += $len
}
foreach ($png in $pngList) { $bw.Write([byte[]]$png) }
$bw.Close(); $fs.Close()

# 4. Compile single-file portable Windows executable (zero external folder needed!)
Write-Host "Compiling self-contained GstStudioApp.exe..." -ForegroundColor Cyan
$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) { throw "C# compiler not found at $csc" }

try {
    & $csc /nologo /optimize+ /target:winexe /out:"$ExePath" /win32icon:"$IconPath" `
        /resource:"$ZipPath",dist.zip `
        /r:System.Windows.Forms.dll `
        /r:System.IO.Compression.dll `
        /r:System.IO.Compression.FileSystem.dll `
        "$CsPath"
    if ($LASTEXITCODE -ne 0) { throw "Compilation failed." }
} finally {
    if (Test-Path $ZipPath) { Remove-Item $ZipPath -Force }
}

# 5. Create Start Menu & Desktop shortcuts (optional)
$wsh = New-Object -ComObject WScript.Shell
$startMenuLnk = Join-Path ([Environment]::GetFolderPath('Programs')) "GST Filing Studio.lnk"
$desktopLnk = Join-Path ([Environment]::GetFolderPath('Desktop')) "GST Filing Studio.lnk"

foreach ($lnkPath in @($startMenuLnk, $desktopLnk)) {
    try {
        $sc = $wsh.CreateShortcut($lnkPath)
        $sc.TargetPath = $ExePath
        $sc.WorkingDirectory = $Root
        $sc.IconLocation = "$IconPath,0"
        $sc.Description = "GST Filing Studio - Standalone Portable GST App"
        $sc.Save()
        Write-Host "  Shortcut:   $lnkPath" -ForegroundColor Green
    } catch {
        Write-Warning "Could not write shortcut $lnkPath (you can pin $ExePath directly)."
    }
}

$sizeKB = [Math]::Round((Get-Item $ExePath).Length / 1KB, 1)
Write-Host "`nDONE! Single-file portable app ($sizeKB KB):" -ForegroundColor Green
Write-Host "  EXE: $ExePath"
Write-Host "Works from ANY folder — no 'dist' folder required!" -ForegroundColor Yellow
