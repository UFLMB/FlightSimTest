param(
    [string]$ProjectDirectory = "C:\Snowpane\decompiled\Schneefenster",
    [string]$CoreProject = "C:\Snowpane\decompiled\Schneefenster.Core\Schneefenster.Core.csproj"
)

$ErrorActionPreference = "Stop"

$projectFile = Join-Path $ProjectDirectory "Schneefenster.csproj"
if (!(Test-Path -LiteralPath $projectFile)) { throw "Project not found: $projectFile" }
if (!(Test-Path -LiteralPath $CoreProject)) { throw "Core project not found: $CoreProject" }
if (!(Get-Command dotnet -ErrorAction SilentlyContinue)) { throw ".NET SDK not found." }

# Never scan previous backups, build output, package caches, or tool folders.
$excluded = '\\(?:\.repair-backup-[^\\]+|bin|obj|\.tools|packages)(?:\\|$)'
$files = Get-ChildItem -LiteralPath $ProjectDirectory -Filter "*.cs" -Recurse -File |
    Where-Object { $_.FullName -notmatch $excluded } |
    Where-Object {
        (Get-Content -LiteralPath $_.FullName -Raw) -match 'LibraryImportAttribute|LibraryImport\s*\(|GeneratedRegexAttribute|GeneratedRegex\s*\('
    }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupRoot = Join-Path $ProjectDirectory ".repair-backup-$stamp"
New-Item -ItemType Directory -Force -Path $backupRoot | Out-Null

$changedFiles = 0
$changedTypes = 0
$changedRegexMethods = 0

foreach ($file in $files) {
    $source = Get-Content -LiteralPath $file.FullName -Raw
    $updated = $source
    $localTypes = 0
    $localRegex = 0

    # LibraryImport source generation requires the containing type to be partial.
    # Limit this change to declarations in files that actually contain source-generator attributes.
    $typePattern = '(?m)^(\s*(?:(?:public|internal|private|protected|static|abstract|sealed|unsafe|readonly|ref|file|new|partial)\s+)*)(class|struct|record)\b'
    $updated = [regex]::Replace($updated, $typePattern, {
        param($match)
        $modifiers = $match.Groups[1].Value
        if ($modifiers -match '(^|\s)partial(\s|$)') { return $match.Value }
        $script:repairTypeCount++
        return $modifiers + "partial " + $match.Groups[2].Value
    })

    # GeneratedRegex declarations also need the partial modifier.
    $regexPattern = '(?s)(\[GeneratedRegex(?:Attribute)?\s*\(.*?\)\]\s*)((?:(?:public|internal|private|protected|static|new|unsafe|extern|virtual|override|sealed)\s+)*)(Regex)\s+([A-Za-z_]\w*)\s*\('
    $updated = [regex]::Replace($updated, $regexPattern, {
        param($match)
        $modifiers = $match.Groups[2].Value
        if ($modifiers -match '(^|\s)partial(\s|$)') { return $match.Value }
        $script:repairRegexCount++
        return $match.Groups[1].Value + $modifiers + "partial " + $match.Groups[3].Value + " " + $match.Groups[4].Value + "("
    })

    $localTypes = $script:repairTypeCount
    $localRegex = $script:repairRegexCount

    if ($updated -cne $source) {
        $relative = $file.FullName.Substring($ProjectDirectory.Length).TrimStart('\')
        $backup = Join-Path $backupRoot $relative
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $backup) | Out-Null
        Copy-Item -LiteralPath $file.FullName -Destination $backup
        Set-Content -LiteralPath $file.FullName -Value $updated -Encoding UTF8 -NoNewline
        $changedFiles++
        $changedTypes += $localTypes
        $changedRegexMethods += $localRegex
        Write-Host "Patched source: $relative"
    }

    $script:repairTypeCount = 0
    $script:repairRegexCount = 0
}

Write-Host ""
Write-Host "Source-generator repair complete."
Write-Host "Source files scanned: $($files.Count)"
Write-Host "Files changed: $changedFiles"
Write-Host "Type declarations changed: $changedTypes"
Write-Host "GeneratedRegex methods changed: $changedRegexMethods"
Write-Host "Backups: $backupRoot"

$log = Join-Path $ProjectDirectory "build-after-auto-repair.log"
& dotnet build $projectFile -c Release 2>&1 | Tee-Object -FilePath $log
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
