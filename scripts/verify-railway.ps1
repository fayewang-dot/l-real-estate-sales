param(
  [Parameter(Mandatory = $true)]
  [string]$BaseUrl
)

$BaseUrl = $BaseUrl.TrimEnd("/")
$paths = @(
  @{ Path = "/"; Name = "Home" },
  @{ Path = "/portal/login"; Name = "Portal login" },
  @{ Path = "/p/south-yarra-demo-prestige"; Name = "Demo proposal (404 ok if not seeded)" }
)

Write-Host ""
Write-Host "Checking $BaseUrl" -ForegroundColor Cyan
Write-Host ""

foreach ($item in $paths) {
  $url = "$BaseUrl$($item.Path)"
  try {
    $r = Invoke-WebRequest -Uri $url -Method Get -TimeoutSec 20 -UseBasicParsing
    $ok = $r.StatusCode -ge 200 -and $r.StatusCode -lt 400
    $color = if ($ok) { "Green" } else { "Yellow" }
    Write-Host ("[{0}] {1} -> {2}" -f $r.StatusCode, $item.Name, $url) -ForegroundColor $color
  } catch {
    $code = $_.Exception.Response.StatusCode.value__
    if (-not $code) { $code = "ERR" }
    Write-Host ("[{0}] {1} -> {2}" -f $code, $item.Name, $url) -ForegroundColor Red
  }
}

Write-Host ""
Write-Host "If home and portal/login return 200, deploy is healthy." -ForegroundColor Gray
Write-Host "Demo /p/... may 404 until you run: npm run seed:demo on Railway." -ForegroundColor Gray
Write-Host ""
Write-Host "Checklist: RAILWAY-CHECKLIST.md" -ForegroundColor Gray
