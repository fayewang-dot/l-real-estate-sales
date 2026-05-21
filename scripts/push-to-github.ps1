# Push L Real Estate Sales to GitHub (ASCII-only for Windows PowerShell)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$git = "C:\Program Files\Git\bin\git.exe"
if (-not (Test-Path $git)) {
  $cmd = Get-Command git -ErrorAction SilentlyContinue
  if ($cmd) { $git = $cmd.Source }
}
if (-not $git) {
  Write-Host "Git not found. Run: winget install Git.Git -e --source winget" -ForegroundColor Red
  exit 1
}

$config = Get-Content "deploy.config.json" -Raw | ConvertFrom-Json
$defaultRepo = $config.githubRepoName
$defaultUser = $config.githubUsername
if (-not $defaultUser) { $defaultUser = "fayewang-dot" }

Write-Host ""
Write-Host "  L Real Estate Sales - Push to GitHub" -ForegroundColor Cyan
Write-Host "  =====================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path ".git")) {
  & $git init
}

$promptUser = "GitHub username [$defaultUser]"
$ghUser = Read-Host $promptUser
if ([string]::IsNullOrWhiteSpace($ghUser)) { $ghUser = $defaultUser }

$promptRepo = "Repository name [$defaultRepo]"
$repoName = Read-Host $promptRepo
if ([string]::IsNullOrWhiteSpace($repoName)) { $repoName = $defaultRepo }

$remoteUrl = "https://github.com/$ghUser/$repoName.git"
Write-Host ""
Write-Host "Remote: $remoteUrl" -ForegroundColor Gray
Write-Host ""
Write-Host "Create an EMPTY repo on GitHub first (no README):" -ForegroundColor Yellow
$newRepoUrl = "https://github.com/new?name=$repoName&owner=$ghUser"
Write-Host "  $newRepoUrl" -ForegroundColor White
Write-Host ""
$ready = Read-Host "Repo created? Type y to continue"
if ($ready -ne "y" -and $ready -ne "Y") {
  Start-Process $newRepoUrl
  exit 0
}

& $git add -A
$status = & $git status --porcelain
if ($status) {
  $hasCommit = & $git rev-parse HEAD 2>$null
  if (-not $hasCommit) {
    & $git -c user.name="L Real Estate Sales" -c user.email="deploy@local" commit -m "Initial commit: L Real Estate prestige sales platform"
  } else {
    & $git -c user.name="L Real Estate Sales" -c user.email="deploy@local" commit -m "Update: deployment configuration" 2>$null
    if ($LASTEXITCODE -ne 0) {
      Write-Host "Nothing new to commit, continuing push..." -ForegroundColor Gray
    }
  }
}

$remotes = & $git remote 2>$null
if ($remotes -contains "origin") {
  & $git remote set-url origin $remoteUrl
} else {
  & $git remote add origin $remoteUrl
}

$branch = (& $git branch --show-current 2>$null)
if (-not $branch) {
  & $git branch -M main
  $branch = "main"
}

Write-Host ""
Write-Host "Pushing to GitHub (browser login may appear)..." -ForegroundColor Cyan
& $git push -u origin $branch
if ($LASTEXITCODE -ne 0) {
  Write-Host ""
  Write-Host "Push failed. Check:" -ForegroundColor Red
  Write-Host "  1) Repo exists at https://github.com/$ghUser/$repoName" -ForegroundColor Red
  Write-Host "  2) You are logged in to GitHub" -ForegroundColor Red
  Write-Host ""
  Write-Host "Token: https://github.com/settings/tokens (enable repo scope)" -ForegroundColor Yellow
  Write-Host "Remote with token: https://<TOKEN>@github.com/$ghUser/$repoName.git" -ForegroundColor Yellow
  exit 1
}

Write-Host ""
Write-Host "Push OK!" -ForegroundColor Green
Write-Host "  https://github.com/$ghUser/$repoName" -ForegroundColor Green
Write-Host ""
Write-Host "Next: deploy on Railway" -ForegroundColor Cyan
Write-Host "  https://railway.com/new" -ForegroundColor White
Write-Host "  See SETUP-GITHUB-RAILWAY.zh-CN.md" -ForegroundColor Gray
Write-Host ""

$open = Read-Host "Open Railway now? (y/n)"
if ($open -eq "y" -or $open -eq "Y") {
  Start-Process "https://railway.com/new"
}
