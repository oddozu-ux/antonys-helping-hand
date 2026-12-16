# Orchestrates build / typecheck / lint / contrast / static gate and records the exact
# command and exit status for each. Runs in pwsh (child_process spawn is EPERM in the sandbox,
# so commands are invoked directly by PowerShell, not from Node).
# Usage: pwsh -File .test-out\harness\run-gates.ps1 [-BaseUrl http://127.0.0.1:3100] [-SkipBuild]
param(
  [string]$BaseUrl = "",
  [switch]$SkipBuild
)
$ErrorActionPreference = "Continue"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
Set-Location $root
$env:npm_config_cache = Join-Path $root ".npm-cache"
$env:NEXT_TELEMETRY_DISABLED = "1"
$logs = Join-Path $root ".test-out\logs"
$reports = Join-Path $root ".test-out\reports"
New-Item -ItemType Directory -Force -Path $logs, $reports | Out-Null
$steps = @()

function Invoke-Step {
  param([string]$Id, [string]$Exe, [string[]]$CmdArgs)
  $started = Get-Date
  $logFile = Join-Path $logs "$Id.log"
  $lines = & $Exe @CmdArgs 2>&1 | ForEach-Object { "$_" }
  $code = $LASTEXITCODE
  $lines | Set-Content -Path $logFile -Encoding UTF8
  $tail = ($lines | Where-Object { $_.Trim().Length -gt 0 } | Select-Object -Last 12) -join "`n"
  $cmdText = "$Exe $($CmdArgs -join ' ')"
  Write-Output ""
  Write-Output "### $Id : $cmdText"
  Write-Output "EXIT=$code ($([math]::Round(((Get-Date) - $started).TotalSeconds,1))s)"
  Write-Output $tail
  $script:steps += [pscustomobject]@{ id = $Id; command = $cmdText; exit = $code; log = ".test-out/logs/$Id.log"; tail = $tail }
}

Invoke-Step -Id "tsc" -Exe "npx.cmd" -CmdArgs @("tsc", "--noEmit")

$pkg = Get-Content (Join-Path $root "package.json") -Raw | ConvertFrom-Json
if ($pkg.scripts.PSObject.Properties.Name -contains "lint") {
  Invoke-Step -Id "lint" -Exe "npm.cmd" -CmdArgs @("run", "lint")
} else {
  $steps += [pscustomobject]@{ id = "lint"; command = "(no lint script in package.json)"; exit = $null; log = $null; tail = "skipped" }
}

if (-not $SkipBuild) {
  Invoke-Step -Id "build" -Exe "npm.cmd" -CmdArgs @("run", "build")
} else {
  $steps += [pscustomobject]@{ id = "build"; command = "(skipped -SkipBuild)"; exit = $null; log = $null; tail = "skipped" }
}

Invoke-Step -Id "contrast" -Exe "node" -CmdArgs @(".test-out\harness\contrast.mjs", "--json", ".test-out\reports\contrast.json")

$gateArgs = @(".test-out\harness\static-gate.mjs", "--root", ".", "--json", ".test-out\reports\static-gate.json")
if ($BaseUrl -ne "") { $gateArgs += @("--base-url", $BaseUrl) }
Invoke-Step -Id "static-gate" -Exe "node" -CmdArgs $gateArgs

$summary = [pscustomobject]@{ startedAt = (Get-Date).ToString("o"); root = $root; steps = $steps }
$summary | ConvertTo-Json -Depth 6 | Set-Content -Path (Join-Path $reports "gates-summary.json") -Encoding UTF8

Write-Output ""
Write-Output "== GATES SUMMARY =="
foreach ($s in $steps) { Write-Output ("{0,4}  {1}  {2}" -f $s.exit, $s.id, $s.command) }
$failed = @($steps | Where-Object { $null -ne $_.exit -and $_.exit -ne 0 })
if ($failed.Count -gt 0) { exit 1 } else { exit 0 }
