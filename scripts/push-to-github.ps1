# Push L Real Estate Sales to GitHub (interactive)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$git = "C:\Program Files\Git\bin\git.exe"
if (-not (Test-Path $git)) {
  $git = (Get-Command git -ErrorAction SilentlyContinue).Source
}
if (-not $git) {
  Write-Host "未找到 Git。请先运行: winget install Git.Git -e --source winget" -ForegroundColor Red
  exit 1
}

$config = Get-Content "deploy.config.json" -Raw | ConvertFrom-Json
$defaultRepo = $config.githubRepoName

Write-Host ""
Write-Host "  L Real Estate Sales — 推送到 GitHub" -ForegroundColor Cyan
Write-Host "  =====================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path ".git")) {
  & $git init
}

$defaultUser = $config.githubUsername
if ($defaultUser) {
  $ghUser = Read-Host "您的 GitHub 用户名 [默认: $defaultUser]"
  if ([string]::IsNullOrWhiteSpace($ghUser)) { $ghUser = $defaultUser }
} else {
  $ghUser = Read-Host "您的 GitHub 用户名 (例如 fayewang-dot)"
}
if ([string]::IsNullOrWhiteSpace($ghUser)) {
  Write-Host "已取消。" -ForegroundColor Yellow
  exit 0
}

$repoName = Read-Host "仓库名 [默认: $defaultRepo]"
if ([string]::IsNullOrWhiteSpace($repoName)) { $repoName = $defaultRepo }

$remoteUrl = "https://github.com/$ghUser/$repoName.git"
Write-Host ""
Write-Host "将使用远程: $remoteUrl" -ForegroundColor Gray
Write-Host ""
Write-Host "请先在浏览器创建空仓库 (不要勾选 README):" -ForegroundColor Yellow
Write-Host "  https://github.com/new?name=$repoName" -ForegroundColor White
Write-Host ""
$ready = Read-Host "已在 GitHub 创建好空仓库? 输入 y 继续"
if ($ready -ne "y" -and $ready -ne "Y") {
  Start-Process "https://github.com/new?name=$repoName"
  exit 0
}

& $git add -A
$status = & $git status --porcelain
if ($status) {
  $hasCommit = & $git rev-parse HEAD 2>$null
  if (-not $hasCommit) {
    & $git -c user.name="L Real Estate Sales" -c user.email="deploy@local" commit -m "Initial commit: L Real Estate prestige sales platform"
  } else {
    & $git -c user.name="L Real Estate Sales" -c user.email="deploy@local" commit -m "Update: deployment and portal configuration" 2>$null
    if ($LASTEXITCODE -ne 0) {
      Write-Host "没有新的更改需要提交，继续推送..." -ForegroundColor Gray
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
Write-Host "正在 push 到 GitHub（可能需要浏览器登录）..." -ForegroundColor Cyan
& $git push -u origin $branch
if ($LASTEXITCODE -ne 0) {
  Write-Host ""
  Write-Host "Push 失败。请确认:" -ForegroundColor Red
  Write-Host "  1) 仓库已在 GitHub 创建" -ForegroundColor Red
  Write-Host "  2) 已登录 GitHub（可安装 GitHub Desktop 或使用 Personal Access Token）" -ForegroundColor Red
  Write-Host ""
  Write-Host "创建 Token: https://github.com/settings/tokens (勾选 repo)" -ForegroundColor Yellow
  Write-Host "推送时使用: https://<TOKEN>@github.com/$ghUser/$repoName.git" -ForegroundColor Yellow
  exit 1
}

Write-Host ""
Write-Host "Push 完成!" -ForegroundColor Green
Write-Host "  仓库: https://github.com/$ghUser/$repoName" -ForegroundColor Green
Write-Host ""
Write-Host "下一步: 打开 Railway 从 GitHub 部署" -ForegroundColor Cyan
Write-Host "  https://railway.com/new" -ForegroundColor White
Write-Host "  详细步骤见 SETUP-GITHUB-RAILWAY.zh-CN.md" -ForegroundColor Gray
Write-Host ""

$open = Read-Host "是否现在打开 Railway 新建项目? (y/n)"
if ($open -eq "y" -or $open -eq "Y") {
  Start-Process "https://railway.com/new"
}
