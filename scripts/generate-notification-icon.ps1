Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot -Parent
$source = [System.Drawing.Bitmap]::FromFile((Join-Path $root "apps/mobile/assets/icon.png"))
$mask = New-Object System.Drawing.Bitmap 1024, 1024, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
try {
  for ($y = 0; $y -lt 1024; $y++) {
    for ($x = 0; $x -lt 1024; $x++) {
      $pixel = $source.GetPixel($x, $y)
      $white = $pixel.R -gt 155 -and $pixel.G -gt 155 -and $pixel.B -gt 155
      $orange = $pixel.R -gt 150 -and $pixel.R -gt ($pixel.G * 1.4) -and $pixel.B -lt 110
      if ($white -or $orange) { $mask.SetPixel($x, $y, [System.Drawing.Color]::White) }
    }
  }
  $master = New-Object System.Drawing.Bitmap 384, 384, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($master)
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.DrawImage($mask, (New-Object System.Drawing.Rectangle 40, 40, 304, 304), (New-Object System.Drawing.Rectangle 180, 170, 664, 686), [System.Drawing.GraphicsUnit]::Pixel)
  $graphics.Dispose()
  $targets = @(
    @{ Path = "apps/mobile/assets/notification-icon.png"; Size = 96 },
    @{ Path = "apps/mobile/android/app/src/main/res/drawable-mdpi/notification_icon.png"; Size = 24 },
    @{ Path = "apps/mobile/android/app/src/main/res/drawable-hdpi/notification_icon.png"; Size = 36 },
    @{ Path = "apps/mobile/android/app/src/main/res/drawable-xhdpi/notification_icon.png"; Size = 48 },
    @{ Path = "apps/mobile/android/app/src/main/res/drawable-xxhdpi/notification_icon.png"; Size = 72 },
    @{ Path = "apps/mobile/android/app/src/main/res/drawable-xxxhdpi/notification_icon.png"; Size = 96 }
  )
  foreach ($target in $targets) {
    $bitmap = New-Object System.Drawing.Bitmap $target.Size, $target.Size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $draw = [System.Drawing.Graphics]::FromImage($bitmap)
    $draw.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $draw.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $draw.DrawImage($master, 0, 0, $target.Size, $target.Size)
    $draw.Dispose()
    $bitmap.Save((Join-Path $root $target.Path), [System.Drawing.Imaging.ImageFormat]::Png)
    $bitmap.Dispose()
  }
  $master.Dispose()
} finally {
  $mask.Dispose()
  $source.Dispose()
}
