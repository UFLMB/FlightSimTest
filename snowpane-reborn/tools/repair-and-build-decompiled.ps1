param(
    [string]$ProjectDirectory = "C:\Snowpane\decompiled\Schneefenster",
    [string]$CoreProject = "C:\Snowpane\decompiled\Schneefenster.Core\Schneefenster.Core.csproj"
)

$ErrorActionPreference = "Stop"

$projectFile = Join-Path $ProjectDirectory "Schneefenster.csproj"
if (!(Test-Path $projectFile)) { throw "Project not found: $projectFile" }
if (!(Test-Path $CoreProject)) { throw "Core project not found: $CoreProject" }
if (!(Get-Command dotnet -ErrorAction SilentlyContinue)) { throw ".NET SDK not found." }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupRoot = Join-Path $ProjectDirectory ".repair-backup-$stamp"
New-Item -ItemType Directory -Force -Path $backupRoot | Out-Null

$files = Get-ChildItem -Path $ProjectDirectory -Filter "*.cs" -Recurse -File |
    Where-Object { (Get-Content -LiteralPath $_.FullName -Raw) -match "LibraryImportAttribute|LibraryImport\s*\(" }

$changedFiles = 0
$changedTypes = 0

foreach ($file in $files) {
    $source = Get-Content -LiteralPath $file.FullName -Raw
    $pattern = '(?m)^(\s*(?:(?:public|internal|private|protected|static|abstract|sealed|unsafe|readonly|ref|file|new|partial)\s+)*)(class|struct|record)\b'
    $script:localChanges = 0

    $updated = [regex]::Replace($source, $pattern, {
        param($match)
        $modifiers = $match.Groups[1].Value
        if ($modifiers -match '(^|\s)partial(\s|$)') { return $match.Value }
        $script:localChanges++
        return $modifiers + "partial " + $match.Groups[2].Value
    })

    $localChanges = $script:localChanges

    if ($updated -cne $source) {
        $relative = $file.FullName.Substring($ProjectDirectory.Length).TrimStart('\')
        $backup = Join-Path $backupRoot $relative
        New-Item -ItemType Directory -Force -Path (Split-Path $backup) | Out-Null
        Copy-Item -LiteralPath $file.FullName -Destination $backup
        Set-Content -LiteralPath $file.FullName -Value $updated -Encoding utf8
        $changedFiles++
        $changedTypes += $localChanges
        Write-Host "Patched: $relative"
    }
}

Write-Host ""
Write-Host "LibraryImport source-generator repair complete."
Write-Host "Files changed: $changedFiles"
Write-Host "Type declarations changed: $changedTypes"
Write-Host "Backups: $backupRoot"

$log = Join-Path $ProjectDirectory "build-after-auto-repair.log"
dotnet build $projectFile -c Release 2>&1 | Tee-Object -FilePath $log
$buildExit = $LASTEXITCODE

if ($buildExit -eq 0) {
    Write-Host ""
    Write-Host "BUILD SUCCEEDED" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "BUILD FAILED (exit $buildExit). Full log: $log" -ForegroundColor Red
    Write-Host "The source changes and backups have been retained for diagnosis."
    exit $buildExit
}
