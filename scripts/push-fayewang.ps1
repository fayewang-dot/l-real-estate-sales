# One-click push for fayewang-dot (no prompts)
$ErrorActionPreference = "Stop"
Set-Location (Split-Path -Parent $PSScriptRoot)

$git = "C:\Program Files\Git\bin\git.exe"
if (-not (Test-Path $git)) {
  $cmd = Get-Command git -ErrorAction SilentlyContinue
  if ($cmd) { $git = $cmd.Source } else { throw "Git not installed" }
}

$remoteUrl = "https://github.com/fayewang-dot/l-real-estate-sales.git"

if (-not (Test-Path ".git")) { & $git init }
& $git remote remove origin 2>$null
& $git remote add origin $remoteUrl
& $git add -A
& $git -c user.name="fayewang-dot" -c user.email="fayewang-dot@users.noreply.github.com" commit -m "Sync local project" 2>$null
& $git branch -M main 2>$null

Write-Host "Pushing to $remoteUrl ..."
& $git push -u origin main
if ($LASTEXITCODE -ne 0) {
  Write-Host "FAILED. Create empty repo first:" -ForegroundColor Red
  Write-Host "https://github.com/new?name=l-real-estate-sales&owner=fayewang-dot" -ForegroundColor Yellow
  exit 1
}
Write-Host "Done: https://github.com/fayewang-dot/l-real-estate-sales" -ForegroundColor Green
