param([string]$positions = "0.15,0.35,0.6,0.75,0.9,0.99")

$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$port = 9377
$prof = "C:\Windows\Temp\cdpps"
$proc = Start-Process -FilePath $chrome -ArgumentList @(
  "--headless=new", "--disable-gpu", "--user-data-dir=$prof",
  "--remote-debugging-port=$port", "--remote-allow-origins=*",
  "--window-size=1280,900", "--hide-scrollbars", "about:blank"
) -PassThru

try {
  $target = $null
  for ($i = 0; $i -lt 30; $i++) {
    try {
      $tabs = Invoke-RestMethod -Uri "http://127.0.0.1:$port/json/list" -TimeoutSec 2
      $target = $tabs | Where-Object { $_.type -eq "page" } | Select-Object -First 1
      if ($target) { break }
    } catch {}
    Start-Sleep -Milliseconds 400
  }
  if (-not $target) { Write-Output "no target"; exit 1 }

  $ws = New-Object System.Net.WebSockets.ClientWebSocket
  $cts = New-Object System.Threading.CancellationTokenSource
  $ws.ConnectAsync([Uri]$target.webSocketDebuggerUrl, $cts.Token).GetAwaiter().GetResult()

  function Send-Cdp($ws, $id, $method, $params) {
    $msg = @{ id = $id; method = $method; params = $params } | ConvertTo-Json -Compress -Depth 6
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($msg)
    $seg = New-Object System.ArraySegment[byte] -ArgumentList @(,$bytes)
    $ws.SendAsync($seg, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $cts.Token).GetAwaiter().GetResult() | Out-Null
    # читаємо доки не отримаємо відповідь з нашим id
    while ($true) {
      $buf = New-Object byte[] 1048576
      $seg2 = New-Object System.ArraySegment[byte] -ArgumentList @(,$buf)
      $ms = New-Object System.IO.MemoryStream
      do {
        $res = $ws.ReceiveAsync($seg2, $cts.Token).GetAwaiter().GetResult()
        $ms.Write($buf, 0, $res.Count)
      } while (-not $res.EndOfMessage)
      $txt = [System.Text.Encoding]::UTF8.GetString($ms.ToArray())
      $obj = $txt | ConvertFrom-Json
      if ($obj.id -eq $id) { return $obj }
    }
  }

  Send-Cdp $ws 1 "Page.enable" @{} | Out-Null
  Send-Cdp $ws 2 "Page.navigate" @{ url = "http://127.0.0.1:53314/index.html" } | Out-Null
  Start-Sleep -Seconds 4
  Send-Cdp $ws 3 "Runtime.evaluate" @{ expression = "document.documentElement.style.scrollBehavior='auto'" } | Out-Null

  $id = 10
  foreach ($p in ($positions -split ",")) {
    $frac = [double]$p
    $expr = "var m=document.documentElement.scrollHeight-innerHeight;scrollTo(0,m*$frac);"
    Send-Cdp $ws $id "Runtime.evaluate" @{ expression = $expr } | Out-Null
    $id++
    Start-Sleep -Milliseconds 1800
    $shot = Send-Cdp $ws $id "Page.captureScreenshot" @{ format = "png" }
    $id++
    $name = "D:\treker-dnya\_shots\ps" + [int]($frac * 100) + ".png"
    [IO.File]::WriteAllBytes($name, [Convert]::FromBase64String($shot.result.data))
    Write-Output "saved $name"
  }
  $ws.CloseAsync([System.Net.WebSockets.WebSocketCloseStatus]::NormalClosure, "", $cts.Token).GetAwaiter().GetResult()
} finally {
  Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
}
