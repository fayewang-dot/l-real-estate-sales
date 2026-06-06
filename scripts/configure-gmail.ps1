# Run from project folder: .\scripts\configure-gmail.ps1
$projectRoot = Split-Path $PSScriptRoot -Parent
$envFile = Join-Path $projectRoot ".env.local"

Write-Host ""
Write-Host "=== Sales OS - Gmail setup ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "You need OAuth credentials from Google Cloud Console."
Write-Host "Quick links (opening in browser):"
Write-Host "  1. Enable Gmail API"
Write-Host "  2. OAuth consent screen (add your Gmail as Test user)"
Write-Host "  3. Create OAuth Client ID (Web application)"
Write-Host ""

Start-Process "https://console.cloud.google.com/apis/library/gmail.googleapis.com"
Start-Sleep -Milliseconds 800
Start-Process "https://console.cloud.google.com/apis/credentials/consent"
Start-Sleep -Milliseconds 800
Start-Process "https://console.cloud.google.com/apis/credentials"

Write-Host "Redirect URI (copy exactly into Google):"
Write-Host "  http://localhost:3000/api/auth/google/callback" -ForegroundColor Yellow
Write-Host ""

$clientId = Read-Host "Paste GOOGLE_CLIENT_ID"
$clientSecret = Read-Host "Paste GOOGLE_CLIENT_SECRET" -AsSecureString
$plainSecret = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
  [Runtime.InteropServices.Marshal]::SecureStringToBSTR($clientSecret)
)

$sessionSecret = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | ForEach-Object { [char]$_ })

$content = @"
# Sales OS - Gmail (do not commit this file)
GOOGLE_CLIENT_ID=$clientId
GOOGLE_CLIENT_SECRET=$plainSecret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback
GMAIL_SESSION_SECRET=$sessionSecret
"@

Set-Content -Path $envFile -Value $content -Encoding UTF8
Write-Host ""
Write-Host "Saved .env.local" -ForegroundColor Green
Write-Host "Now restart dev server:  npm run dev:clean" -ForegroundColor Green
Write-Host "Then open: http://localhost:3000/settings/gmail and click Connect Gmail"
Write-Host ""
