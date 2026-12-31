$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$WinDir = $PSScriptRoot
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

# 2. Generate crisp multi-size ICO icon (Indigo -> Violet rounded badge with white "GS")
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

    $fontSize = [float]($size * 0.44)
    $font = New-Object System.Drawing.Font("Segoe UI", $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString("GS", $font, [System.Drawing.Brushes]::White, (New-Object System.Drawing.RectangleF(0, ($size * 0.02), $size, $size)), $sf)

    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $bytes = $ms.ToArray()

    $ms.Dispose(); $font.Dispose(); $brush.Dispose(); $path.Dispose(); $g.Dispose(); $bmp.Dispose()
    return ,$bytes
}

$sizes = @(16, 32, 48, 256)
$pngList = @()
foreach ($s in $sizes) { $pngList += ,(New-IconPngBytes $s) }

$fs = [System.IO.File]::Create($IconPath)
$bw = New-Object System.IO.BinaryWriter($fs)
# ICONDIR header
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

# 3. Compile native Windows launcher (.exe, zero console window)
Write-Host "Compiling GstStudioApp.exe..." -ForegroundColor Cyan
$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) { throw "C# compiler not found at $csc" }

& $csc /nologo /optimize+ /target:winexe /out:"$ExePath" /win32icon:"$IconPath" /r:System.Windows.Forms.dll "$CsPath"
if ($LASTEXITCODE -ne 0) { throw "Compilation failed." }

# 4. Create Start Menu & Desktop shortcuts (ready to pin to taskbar!)
Write-Host "Creating Start Menu and Desktop shortcuts..." -ForegroundColor Cyan
$wsh = New-Object -ComObject WScript.Shell
$startMenuLnk = Join-Path ([Environment]::GetFolderPath('Programs')) "GST Filing Studio.lnk"
$desktopLnk = Join-Path ([Environment]::GetFolderPath('Desktop')) "GST Filing Studio.lnk"

foreach ($lnkPath in @($startMenuLnk, $desktopLnk)) {
    try {
        $sc = $wsh.CreateShortcut($lnkPath)
        $sc.TargetPath = $ExePath
        $sc.WorkingDirectory = $Root
        $sc.IconLocation = "$IconPath,0"
        $sc.Description = "GST Filing Studio - Local-first GST drafting tool"
        $sc.Save()
        Write-Host "  Shortcut:   $lnkPath" -ForegroundColor Green
    } catch {
        Write-Warning "Could not write shortcut $lnkPath (create manually by right-clicking $ExePath -> Send to -> Desktop / Pin to taskbar)."
    }
}

Write-Host "`nDONE!" -ForegroundColor Green
Write-Host "  EXE:        $ExePath"
Write-Host "`nRight-click 'GstStudioApp.exe' (or the 'GST Filing Studio' shortcut) -> Pin to taskbar!" -ForegroundColor Yellow
