$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$base = 'https://bdesigner.star-kids.info'
foreach ($dir in @('raw','questions','indexes')) { New-Item -ItemType Directory -Force -Path (Join-Path $root $dir) | Out-Null }
function Fetch($url,$path) {
  if (!(Test-Path -LiteralPath $path)) {
    for ($attempt=1; $attempt -le 3; $attempt++) {
      try { Invoke-WebRequest -Uri $url -OutFile $path -TimeoutSec 45; break }
      catch { if ($attempt -eq 3) { throw }; Start-Sleep -Seconds 2 }
    }
  }
  return Get-Content -Raw -LiteralPath $path
}
$index = Get-Content -Raw -LiteralPath (Join-Path $root 'all114.html')
$filter = Get-Content -Raw -LiteralPath (Join-Path $root 'filter114.html')
$catSelect = [regex]::Match($filter,'(?s)<select name="cata_filter">(.*?)</select>').Groups[1].Value
$members = @{}
$categories = @()
foreach ($m in [regex]::Matches($catSelect,'<option value="([^"]+)"')) {
  $cat = [System.Net.WebUtility]::HtmlDecode($m.Groups[1].Value)
  $url = "$base/blockly2/index.php?year_filter=114&cata_filter=$([uri]::EscapeDataString($cat))&do_search=1"
  $page = Fetch $url (Join-Path $root "indexes/$cat.html")
  $ids = @([regex]::Matches($page,'<tr><td>(\d+)</td><td>') | ForEach-Object { [int]$_.Groups[1].Value })
  foreach ($id in $ids) { if (!$members.ContainsKey($id)) { $members[$id] = @() }; $members[$id] += $cat }
  $categories += [pscustomobject]@{ category=$cat; count=$ids.Count; ids=$ids; source=$url }
  Write-Output "Category: $cat ($($ids.Count))"
}
$categories | ConvertTo-Json -Depth 6 | Set-Content -Encoding utf8 (Join-Path $root 'categories.json')
$records = @()
foreach ($m in [regex]::Matches($index,'<tr><td>(\d+)</td><td>(.*?)</td>')) {
  $id = [int]$m.Groups[1].Value
  $title = [System.Net.WebUtility]::HtmlDecode($m.Groups[2].Value).Trim()
  $special = $id -ge 97 -and $id -le 101
  $url = if ($special) { "$base/blockly2/index91.php?value=$id" } else { "$base/blockly/demos/code/index43.php?value=$id" }
  try {
    $rawPath = if ($special) { "raw/special-$id.html" } else { "raw/$id.html" }
    $raw = Fetch $url (Join-Path $root $rawPath)
    if ($special) {
      $body = [regex]::Match($raw,'(?s)<div class="container">(.*?)<div class="btn-group">').Groups[1].Value.Trim()
      $body = "<h1>$title</h1>" + $body
    } else {
      $body = [regex]::Match($raw,'(?s)<div class="container">(.*?)(?=<div hidden>|<div class="test-case">)').Groups[1].Value.Trim()
      if (!$body.Contains('questionTitle')) { throw "Missing question statement for $id" }
    }
    $body = [regex]::Replace($body,'(?s)<script\b.*?</script>','')
    $body = $body -replace '(?is)<input\b[^>]*>',''
    $body = $body -replace '(?is)<div\b[^>]*>','' -replace '(?is)</div>',''
    $html = "<!doctype html><html lang='zh-Hant'><meta charset='utf-8'><title>$title</title><style>body{font-family:Arial,sans-serif;max-width:1000px;margin:32px auto;line-height:1.7}table{border-collapse:collapse;width:100%;margin:20px 0}td,th{border:1px solid #bbb;padding:10px}img{max-width:100%}</style><p>題庫 ID：$id ｜ 分類：$($members[$id] -join '、') ｜ <a href='$url'>線上原題</a></p>$body</html>"
    $html | Set-Content -Encoding utf8 (Join-Path $root "questions/$id.html")
    $plain = $body -replace '(?i)<br\s*/?>',"`n" -replace '(?i)</(?:tr|table|h2|th|td|strong|span)>',"`n" -replace '(?is)</?(?:table|tbody|thead|tr|td|th|h[1-6]|center|strong|b|i|p|span|br|img|ul|ol|li|em|a|font|div|form|sub|sup)\b[^>]*>',''
    $plain = [System.Net.WebUtility]::HtmlDecode($plain)
    $plain | Set-Content -Encoding utf8 (Join-Path $root "questions/$id.txt")
    $records += [pscustomobject]@{ id=$id; title=$title; year=114; categories=@($members[$id]); type=$(if ($special) {'素養題'} else {'程式實作'}); source=$url; blockly=$(if ($special) {''} else {$url}); scratch=$(if ($special) {''} else {"$base/blockly2/index34.php?value=$id"}); local="questions/$id.html"; text=$plain; status='downloaded' }
    Write-Output "Question $id : $title"
  } catch {
    $records += [pscustomobject]@{ id=$id; title=$title; status='failed'; error=$_.ToString() }
    Write-Output "FAILED $id : $_"
  }
  $records | ConvertTo-Json -Depth 8 | Set-Content -Encoding utf8 (Join-Path $root 'catalog.json')
}
Write-Output "Complete: $($records.Count) questions"
