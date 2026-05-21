# L Real Estate Sales — start local dev server
Set-Location $PSScriptRoot\..

if (-not (Test-Path "node_modules")) {
  Write-Host "Installing dependencies..."
  npm install
}

if (-not (Test-Path ".env.local")) {
  Copy-Item ".env.example" ".env.local"
  Write-Host "Created .env.local"
}

if (-not (Test-Path ".data\sales-records.json")) {
  Write-Host "Seeding sales records..."
  node scripts/scrape-sold-listings.mjs 2>$null
  if (-not (Test-Path ".data\sales-records.json")) {
    Copy-Item "scripts\sales-records-seed.json" ".data\sales-records.json" -ErrorAction SilentlyContinue
  }
}

Write-Host "Seeding demo presentation..."
node scripts/seed-demo.mjs

Write-Host ""
Write-Host "Starting at http://localhost:3000"
Write-Host "  Create: http://localhost:3000/create"
Write-Host "  Sample: http://localhost:3000/p/south-yarra-demo-prestige"
Write-Host ""

npm run dev
