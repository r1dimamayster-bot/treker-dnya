param([string]$src, [string]$dst, [int]$x, [int]$y, [int]$w, [int]$h, [int]$scale = 2)
Add-Type -AssemblyName System.Drawing
$im = [System.Drawing.Image]::FromFile($src)
$bmp = New-Object System.Drawing.Bitmap($im, $im.Width, $im.Height)
$rect = New-Object System.Drawing.Rectangle($x, $y, $w, $h)
$crop = $bmp.Clone($rect, $bmp.PixelFormat)
$big = New-Object System.Drawing.Bitmap($crop, ($w * $scale), ($h * $scale))
$big.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png)
$im.Dispose(); $crop.Dispose(); $big.Dispose(); $bmp.Dispose()
Write-Output "cropped"
