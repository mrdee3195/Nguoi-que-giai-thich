param([string]$Mode="V12",[int]$Width=300)
$ErrorActionPreference="Stop"
Add-Type -AssemblyName System.Drawing
$folder=Join-Path (Get-Location).Path 'luu-tam/v13'
$height=[int]($Width*16/9)
function Write-FrameBoard($names,$versions,$cols,$file){
 $canvas=[Drawing.Bitmap]::new(($Width+8)*$cols+8,($height+45)*[int]($names.Count*$versions.Count/$cols)+8)
 $graphics=[Drawing.Graphics]::FromImage($canvas)
 $graphics.Clear([Drawing.Color]::FromArgb(19,26,33))
 $graphics.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
 $font=[Drawing.Font]::new('Segoe UI',13,[Drawing.FontStyle]::Bold)
 $i=0
 foreach($name in $names){
   foreach($v in $versions){
     $x=8+($i%$cols)*($Width+8)
     $y=8+[Math]::Floor($i/$cols)*($height+45)
     $src=[Drawing.Image]::FromFile((Join-Path $folder "$v/$name.jpg"))
     $info=(Get-Content (Join-Path $folder "$v/metrics.json") -Raw -Encoding UTF8|ConvertFrom-Json).$name
     $pen=if($v -eq 'V12'){[Drawing.Brushes]::WhiteSmoke}else{[Drawing.Brushes]::Aquamarine}
     $graphics.DrawString("$v    /    $($info.shot)    ·    f$($info.frame)",$font,$pen,$x,($y+4))
     $graphics.DrawImage($src,[int]$x,[int]($y+37),[int]$Width,[int]$height)
     $src.Dispose()
     $i++
   }
 }
 if($Mode -eq "pairs"){
   $path=Join-Path (Get-Location).Path "phan-tich/mrdee-v13"
   [void][IO.Directory]::CreateDirectory($path)
   $encoder=[Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
   $params=[Drawing.Imaging.EncoderParameters]::new(1)
   $params.Param[0]=[Drawing.Imaging.EncoderParameter]::new([Drawing.Imaging.Encoder]::Quality,[long]94)
   $canvas.Save((Join-Path $path "$file.jpg"),$encoder,$params)
   $params.Dispose()
 }else{$canvas.Save((Join-Path $folder "$file.png"),[Drawing.Imaging.ImageFormat]::Png)}
 $graphics.Dispose()
 $font.Dispose()
 $canvas.Dispose()
}
$shots=@('trang','lao','ngua','bang','me','ban')
if($Mode -eq "pairs"){
 $a=Get-Content (Join-Path $folder 'V12/metrics.json') -Raw | ConvertFrom-Json
 $b=Get-Content (Join-Path $folder 'V13/metrics.json') -Raw | ConvertFrom-Json
 foreach($key in $shots){
   foreach($f in 'w','h','frame','camera','chapter','shot','source'){
     if($a.$key.$f -ne $b.$key.$f){throw "Mismatch $key $f"}
   }
   Write-FrameBoard @($key) @('V12','V13') 2 "compare-$key"
 }
}else{ Write-FrameBoard $shots @($Mode) 3 "preview-$Mode" }
