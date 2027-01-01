# Builds a signed release (installer + latest.json for the in-app updater).
# The signing key stays outside the repository: %USERPROFILE%\.tauri\lazypoe2-updater.key.
# Then upload the files from src-tauri\target\release\bundle\nsis to a GitHub release
# (see RELEASE.md).
$ErrorActionPreference = 'Stop'
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
Set-Location (Join-Path $PSScriptRoot '..')

$key = Join-Path $env:USERPROFILE '.tauri\lazypoe2-updater.key'
if (-not (Test-Path $key)) { throw "Signing key not found: $key" }
if (-not (Test-Path 'src-tauri\supporter.key')) { Write-Warning 'src-tauri\supporter.key is missing: donor codes will not work in this build.' }
$env:TAURI_SIGNING_PRIVATE_KEY = Get-Content $key -Raw
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = ''

function Invoke-Npm {
    param([Parameter(Mandatory)][string[]]$Arguments)
    $global:LASTEXITCODE = 0
    & npm @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "npm $($Arguments -join ' ') failed with exit code $LASTEXITCODE"
    }
}

function Invoke-Cargo {
    param([Parameter(Mandatory)][string[]]$Arguments)
    $global:LASTEXITCODE = 0
    & cargo @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "cargo $($Arguments -join ' ') failed with exit code $LASTEXITCODE"
    }
}

Invoke-Npm @('run', 'data')
Invoke-Npm @('test')
# Not --locked: the version bump of a release updates Cargo.lock.
Invoke-Cargo @('test', '--manifest-path', 'src-tauri/Cargo.toml')
Invoke-Npm @('run', 'tauri', 'build')

# Beta only (src-tauri/src/ritual): nothing of it may be in a released version.
$program = [Text.Encoding]::ASCII.GetString([IO.File]::ReadAllBytes((Resolve-Path 'src-tauri\target\release\lazy-poe2.exe')))
foreach ($word in 'ritual_download', 'ritual-download', 'ritual_status', 'ritual-status', 'show_ritual', 'show-ritual', 'ritual-beta', 'Ritual pictures', 'Ritual rewards') {
    if ($program.Contains($word)) { throw "The Ritual prices are for the beta only, and this version has them: $word" }
}

$version = (Get-Content 'src-tauri\tauri.conf.json' -Raw | ConvertFrom-Json).version
$dir = 'src-tauri\target\release\bundle\nsis'
$setup = Get-ChildItem $dir -Filter "*_${version}_*-setup.exe" | Select-Object -First 1
# [string]: Get-Content adds hidden properties (PSPath…) that ConvertTo-Json would write out.
$sig = [string](Get-Content "$($setup.FullName).sig" -Raw)
$url = "https://github.com/andyanthoine/LazyPoe2/releases/download/v$version/$($setup.Name)"
$notes = [string](Get-Content 'RELEASE-NOTES.md' -Raw -Encoding UTF8)
$json = @{
    version = $version
    notes = $notes.Trim()
    pub_date = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
    platforms = @{ 'windows-x86_64' = @{ signature = $sig.Trim(); url = $url } }
} | ConvertTo-Json -Depth 5
# UTF-8 without BOM: the updater's JSON parser refuses a BOM.
[IO.File]::WriteAllText((Join-Path (Resolve-Path $dir) 'latest.json'), $json, (New-Object Text.UTF8Encoding $false))

Write-Host "Release files in $dir : $($setup.Name), latest.json" -ForegroundColor Green
