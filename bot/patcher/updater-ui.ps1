$ErrorActionPreference = 'Continue'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$avBmp = $null
$avCand = @(
  (Join-Path (Join-Path $cfgStageDir 'bot\installer') 'avatar.png'),
  (Join-Path (Join-Path $cfgBotDir 'installer') 'avatar.png')
)
foreach ($p in $avCand) {
  if (Test-Path $p) {
    try {
      $bytes = [System.IO.File]::ReadAllBytes($p)
      $ms = New-Object System.IO.MemoryStream(, $bytes)
      $avBmp = [System.Drawing.Image]::FromStream($ms)
      break
    } catch {}
  }
}

$f = New-Object System.Windows.Forms.Form
$f.FormBorderStyle = 'None'
$f.StartPosition = 'CenterScreen'
$f.TopMost = $true
$f.Size = New-Object System.Drawing.Size(480, 224)
$f.BackColor = [System.Drawing.Color]::FromArgb(8, 13, 28)
$pi = $f.GetType().GetProperty('DoubleBuffered', [System.Reflection.BindingFlags]'Instance,NonPublic')
if ($pi) { $pi.SetValue($f, $true, $null) }

function New-RoundPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$rad) {
  $gp = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $rad * 2
  $gp.AddArc($x, $y, $d, $d, 180, 90)
  $gp.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $gp.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $gp.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $gp.CloseFigure()
  return $gp
}
$f.Region = New-Object System.Drawing.Region((New-RoundPath 0 0 $f.Width $f.Height 24))

$script:msg = 'Đang chuẩn bị cập nhật ruaxbonz…'
$script:pct = 12
$script:ang = 0

$fntTitle = New-Object System.Drawing.Font('Segoe UI', 14.5, [System.Drawing.FontStyle]::Bold)
$fntSub = New-Object System.Drawing.Font('Segoe UI', 9)
$fntStat = New-Object System.Drawing.Font('Segoe UI', 9.5, [System.Drawing.FontStyle]::Bold)
$fntPill = New-Object System.Drawing.Font('Segoe UI', 8, [System.Drawing.FontStyle]::Bold)
$fntFoot = New-Object System.Drawing.Font('Segoe UI', 8.5)

$f.Add_Paint({
  param($s, $e)
  $g = $e.Graphics
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
  $w = $s.ClientSize.Width; $h = $s.ClientSize.Height

  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush((New-Object System.Drawing.Point(0, 0)), (New-Object System.Drawing.Point($w, $h)), [System.Drawing.Color]::FromArgb(7, 11, 24), [System.Drawing.Color]::FromArgb(14, 23, 46))
  $g.FillRectangle($bg, 0, 0, $w, $h)
  $bg.Dispose()

  $gl1 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(28, 56, 189, 248))
  $g.FillEllipse($gl1, -40, -50, 220, 190)
  $gl1.Dispose()
  $gl2 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(24, 167, 139, 250))
  $g.FillEllipse($gl2, $w - 170, $h - 140, 210, 180)
  $gl2.Dispose()

  $sheen = New-Object System.Drawing.Drawing2D.LinearGradientBrush((New-Object System.Drawing.Point(0, 0)), (New-Object System.Drawing.Point(0, 74)), [System.Drawing.Color]::FromArgb(24, 255, 255, 255), [System.Drawing.Color]::FromArgb(0, 255, 255, 255))
  $g.FillRectangle($sheen, 0, 0, $w, 74)
  $sheen.Dispose()

  $ox = 26; $oy = 26; $os = 58
  $aura = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(35, 56, 189, 248))
  $g.FillEllipse($aura, $ox - 6, $oy - 6, $os + 12, $os + 12)
  $aura.Dispose()
  $p1 = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(230, 56, 189, 248), 2.5)
  $g.DrawArc($p1, $ox - 3, $oy - 3, $os + 6, $os + 6, $script:ang, 220)
  $p1.Dispose()
  $p2 = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(210, 167, 139, 250), 2.0)
  $g.DrawArc($p2, $ox - 3, $oy - 3, $os + 6, $os + 6, (360 - ($script:ang * 1.4 % 360)), 140)
  $p2.Dispose()

  if ($avBmp) {
    $st = $g.Save()
    $clip = New-Object System.Drawing.Drawing2D.GraphicsPath
    $clip.AddEllipse($ox + 2, $oy + 2, $os - 4, $os - 4)
    $g.SetClip($clip)
    $cx = $ox + ($os / 2.0); $cy = $oy + ($os / 2.0)
    $g.TranslateTransform($cx, $cy)
    $g.RotateTransform(($script:ang * 0.8) % 360)
    $g.DrawImage($avBmp, -($os - 4) / 2.0, -($os - 4) / 2.0, $os - 4, $os - 4)
    $g.Restore($st)
    $clip.Dispose()
  }

  $bWhite = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(248, 250, 252))
  $bSub = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(148, 163, 184))
  $bCyan = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(186, 230, 253))
  $bPct = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(125, 211, 252))
  $g.DrawString('ruaxbonz.com', $fntTitle, $bWhite, 98, 28)
  $g.DrawString('Zalo PC v25.2.2 · Apple Liquid Glass', $fntSub, $bSub, 99, 57)

  $pillGp = New-RoundPath ($w - 118) 28 94 24 12
  $pillBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(34, 56, 189, 248))
  $pillBd = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(95, 125, 211, 252), 1)
  $g.FillPath($pillBg, $pillGp); $g.DrawPath($pillBd, $pillGp)
  $g.DrawString('Apple Glass', $fntPill, $bCyan, ($w - 104), 32)
  $pillGp.Dispose(); $pillBg.Dispose(); $pillBd.Dispose()

  $cardGp = New-RoundPath 22 104 ($w - 44) 76 14
  $cardBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(16, 255, 255, 255))
  $cardBd = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(36, 255, 255, 255), 1)
  $g.FillPath($cardBg, $cardGp); $g.DrawPath($cardBd, $cardGp)
  $cardGp.Dispose(); $cardBg.Dispose(); $cardBd.Dispose()

  $g.DrawString($script:msg, $fntStat, $bWhite, 36, 118)
  $pctTxt = "$($script:pct)%"
  $szP = $g.MeasureString($pctTxt, $fntStat)
  $g.DrawString($pctTxt, $fntStat, $bPct, ($w - 36 - $szP.Width), 118)

  $tx = 36; $ty = 148; $tw = $w - 72; $th = 12
  $trGp = New-RoundPath $tx $ty $tw $th 6
  $trBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(180, 8, 12, 26))
  $g.FillPath($trBg, $trGp)
  $trGp.Dispose(); $trBg.Dispose()

  $fw = [Math]::Max(14, [int]($tw * [Math]::Min(100, [Math]::Max(0, $script:pct)) / 100))
  $flGp = New-RoundPath $tx $ty $fw $th 6
  $flBg = New-Object System.Drawing.Drawing2D.LinearGradientBrush((New-Object System.Drawing.Point($tx, $ty)), (New-Object System.Drawing.Point(($tx + $tw), $ty)), [System.Drawing.Color]::FromArgb(37, 99, 235), [System.Drawing.Color]::FromArgb(167, 139, 250))
  $g.FillPath($flBg, $flGp)
  $flGp.Dispose(); $flBg.Dispose()

  $foot = 'Đang áp dụng cập nhật — vui lòng không tắt cửa sổ…'
  $szF = $g.MeasureString($foot, $fntFoot)
  $g.DrawString($foot, $fntFoot, $bSub, (($w - $szF.Width) / 2), 192)

  $rim = New-RoundPath 1 1 ($w - 2) ($h - 2) 23
  $rimP = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(80, 125, 211, 252), 1.4)
  $g.DrawPath($rimP, $rim)
  $rim.Dispose(); $rimP.Dispose()
  $bWhite.Dispose(); $bSub.Dispose(); $bCyan.Dispose(); $bPct.Dispose()
})

function Set-Ui($msg, $pct) {
  $script:msg = $msg
  $script:pct = $pct
  $script:ang = ($script:ang + 18) % 360
  $f.Invalidate()
  $f.Update()
  [System.Windows.Forms.Application]::DoEvents()
}

function Step-Wait([int]$ms) {
  $end = (Get-Date).AddMilliseconds($ms)
  while ((Get-Date) -lt $end) {
    $script:ang = ($script:ang + 12) % 360
    $f.Invalidate()
    $f.Update()
    [System.Windows.Forms.Application]::DoEvents()
    Start-Sleep -Milliseconds 45
  }
}

$f.Show()
Set-Ui 'Đang đóng Zalo để cập nhật…' 18
Step-Wait 900
for ($i = 0; $i -lt 18; $i++) {
  $p = Get-Process -Name 'Zalo*' -ErrorAction SilentlyContinue
  if (-not $p) { break }
  if ($i -ge 9) { $p | Stop-Process -Force -ErrorAction SilentlyContinue }
  Step-Wait 260
}

Set-Ui 'Đang chép tệp cập nhật mới…' 44
$stageBot = Join-Path $cfgStageDir 'bot'
if (Test-Path $stageBot) {
  Copy-Item -Path (Join-Path $stageBot '*') -Destination $cfgBotDir -Recurse -Force
  $verFile = Join-Path $stageBot 'version.json'
  if (Test-Path $verFile) { Copy-Item -Path $verFile -Destination (Join-Path $cfgInstallDir 'version.json') -Force }
}
try {
  $wsh = New-Object -ComObject WScript.Shell
  $icoCand = @(
    (Join-Path (Join-Path $cfgInstallDir 'Zalo-25.2.2\resources') 'ruaxbonz.ico'),
    (Join-Path (Join-Path $cfgBotDir 'installer') 'app-full.ico'),
    $cfgLauncherExe
  )
  $useIco = ($icoCand | Where-Object { Test-Path $_ } | Select-Object -First 1) + ',0'
  $deskUser = [Environment]::GetFolderPath('Desktop')
  $lnkDirs = @(
    $deskUser,
    [Environment]::GetFolderPath('CommonDesktopDirectory'),
    (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'),
    (Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar')
  )
  foreach ($lr in $lnkDirs) {
    if ($lr -and (Test-Path $lr)) {
      Get-ChildItem -Path $lr -Filter '*.lnk' -Recurse -ErrorAction SilentlyContinue | ForEach-Object {
        try {
          $sc = $wsh.CreateShortcut($_.FullName)
          $tp = [string]$sc.TargetPath
          if ($_.Name -match 'ruaxbonz|zalo' -or $tp -match 'ruaxbonz|Zalo-\d') {
            if ($_.Name -notmatch 'Gỡ cài') {
              $sc.TargetPath = $cfgLauncherExe
              $sc.WorkingDirectory = $cfgInstallDir
              $sc.IconLocation = $useIco
              $sc.Save()
            }
          }
        } catch {}
      }
    }
  }
  if ($deskUser -and (Test-Path $deskUser)) {
    $hasDesk = @(Get-ChildItem -Path $deskUser -Filter '*ruaxbonz*.lnk' -ErrorAction SilentlyContinue).Count -gt 0
    if (-not $hasDesk) {
      $scNew = $wsh.CreateShortcut((Join-Path $deskUser 'ruaxbonz Zalo PC.lnk'))
      $scNew.TargetPath = $cfgLauncherExe
      $scNew.WorkingDirectory = $cfgInstallDir
      $scNew.IconLocation = $useIco
      $scNew.Save()
    }
  }
} catch {}
Step-Wait 350

Set-Ui 'Đang kích hoạt giao diện & vá app.asar…' 72
if (Test-Path $cfgOrigAsar) { Copy-Item -Path $cfgOrigAsar -Destination $cfgAsar -Force }
$cliFile = Join-Path (Join-Path $cfgBotDir 'patcher') 'cli.js'
try {
  $env:ELECTRON_RUN_AS_NODE = '1'
  $proc = Start-Process -FilePath $cfgExecPath -ArgumentList @($cliFile, '--no-pause', $cfgAsar) -WindowStyle Hidden -PassThru
  while ($proc -and -not $proc.HasExited) {
    $script:ang = ($script:ang + 14) % 360
    if ($script:pct -lt 94) { $script:pct = [Math]::Min(94, $script:pct + 1) }
    $f.Invalidate()
    $f.Update()
    [System.Windows.Forms.Application]::DoEvents()
    Start-Sleep -Milliseconds 50
  }
} catch {} finally {
  Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
  Remove-Item -Path $cfgStageDir -Recurse -Force -ErrorAction SilentlyContinue
  Set-Ui 'Hoàn tất! Đang mở lại ruaxbonz…' 100
  Start-Process -FilePath $cfgLauncherExe -WorkingDirectory $cfgInstallDir
  Step-Wait 2400
  $f.Close(); $f.Dispose()
  Remove-Item -Path $cfgPsPath -Force -ErrorAction SilentlyContinue
}
