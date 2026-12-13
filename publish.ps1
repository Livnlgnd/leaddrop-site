param(
  [string]$Domain = "",
  [string]$OneTime = "",
  [string]$Subscription = "",
  [ValidateSet("stripe", "lemonsqueezy")][string]$Provider = "stripe",
  [switch]$NoPush
)

$ErrorActionPreference = "Stop"
$repo = $PSScriptRoot
$engine = Split-Path $repo -Parent

if ($Domain) {
  $base = ""
  $public = "https://$Domain"
} else {
  $base = "/leaddrop-site"
  $public = "https://livnlgnd.github.io/leaddrop-site"
}

$args = @(
  "-m", "leadengine.static_build",
  "--out", (Join-Path $repo "docs"),
  "--base", $base,
  "--public-url", $public,
  "--payment-provider", $Provider
)
if ($OneTime) { $args += @("--payment-one-time", $OneTime) }
if ($Subscription) { $args += @("--payment-subscription", $Subscription) }
if ($Domain) { $args += @("--cname", $Domain) }

Push-Location $engine
python @args
Pop-Location

if ($NoPush) {
  Write-Host "Build complete (not pushed)."
  exit 0
}

Push-Location $repo
git add -A
if (git diff --cached --quiet) {
  Write-Host "No changes to publish."
} else {
  $stamp = Get-Date -Format "yyyy-MM-dd HH:mm"
  git commit -m "Rebuild storefront $stamp" | Out-Null
  git push
  Write-Host "Pushed. GitHub Actions will deploy in about a minute."
}
Pop-Location
