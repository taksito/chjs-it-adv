$ErrorActionPreference='Stop'
$records=Get-Content -Raw (Join-Path $PSScriptRoot 'catalog.json') | ConvertFrom-Json
New-Item -ItemType Directory -Force -Path (Join-Path $PSScriptRoot 'assets') | Out-Null
$log=@()
foreach ($r in $records) {
  $path=Join-Path $PSScriptRoot $r.local
  $html=Get-Content -Raw -LiteralPath $path
  $matches=[regex]::Matches($html,'(?i)<img\b[^>]*?src\s*=\s*["'']?([^\s"''>]+)')
  foreach ($m in $matches) {
    $src=$m.Groups[1].Value
    $url=[uri]::new([uri]$r.source,$src).AbsoluteUri
    $filename="$($r.id)-$([uri]::new($url).Segments[-1])"
    $dest=Join-Path $PSScriptRoot "assets/$filename"
    try {
      if (!(Test-Path -LiteralPath $dest)) { Invoke-WebRequest -Uri $url -OutFile $dest -TimeoutSec 30 }
      $html=$html.Replace($src,"../assets/$filename")
      $log += [pscustomobject]@{id=$r.id;url=$url;file="assets/$filename";status='downloaded'}
    } catch { $log += [pscustomobject]@{id=$r.id;url=$url;status='failed';error=$_.ToString()} }
  }
  $html | Set-Content -Encoding utf8 -LiteralPath $path
}
$log | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 (Join-Path $PSScriptRoot 'assets-log.json')
$log | Format-Table id,status,url
