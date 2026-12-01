param(
    [string]$ProjectDirectory = "C:\Snowpane\decompiled\Schneefenster",
    [string]$CoreProject = "C:\Snowpane\decompiled\Schneefenster.Core\Schneefenster.Core.csproj"
)

$ErrorActionPreference = "Stop"

$projectFile = Join-Path $ProjectDirectory "Schneefenster.csproj"
if (!(Test-Path -LiteralPath $projectFile)) { throw "Project not found: $projectFile" }
if (!(Test-Path -LiteralPath $CoreProject)) { throw "Core project not found: $CoreProject" }
if (!(Get-Command dotnet -ErrorAction SilentlyContinue)) { throw ".NET SDK not found." }

# Exclude prior backups and generated/build directories.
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
$changedLibraryMethods = 0
$changedRegexMethods = 0

foreach ($file in $files) {
    $source = Get-Content -LiteralPath $file.FullName -Raw
    $updated = $source
    $script:typeCount = 0
    $script:libraryCount = 0
    $script:regexCount = 0

    # Source-generator containing types must be partial.
    $typePattern = '(?m)^(\s*(?:(?:public|internal|private|protected|static|abstract|sealed|unsafe|readonly|ref|file|new|partial)\s+)*)(class|struct|record)\b'
    $updated = [regex]::Replace($updated, $typePattern, {
        param($m)
        $mods = $m.Groups[1].Value
        if ($mods -match '(^|\s)partial(\s|$)') { return $m.Value }
        $script:typeCount++
        return $mods + "partial " + $m.Groups[2].Value
    })

    # LibraryImport methods must be static partial declarations, not extern methods.
    $libraryPattern = '(?s)(\[LibraryImport(?:Attribute)?\s*\(.*?\)\]\s*)(?<mods>(?:(?:public|internal|private|protected|static|extern|unsafe|new|partial)\s+)*)(?<sig>(?:[\w:.?<>\[\],*]+\s+)+[A-Za-z_]\w*\s*\([^;{}]*\)\s*;)'
    $updated = [regex]::Replace($updated, $libraryPattern, {
        param($m)
        $mods = $m.Groups["mods"].Value -replace '\bextern\s+', ''
        if ($mods -notmatch '(^|\s)static(\s|$)') { $mods += "static " }
        if ($mods -notmatch '(^|\s)partial(\s|$)') {
            $mods = [regex]::Replace($mods, '\bstatic\b', 'static partial', 1)
        }
        if ($mods -eq $m.Groups["mods"].Value) { return $m.Value }
        $script:libraryCount++
        return $m.Groups[1].Value + $mods + $m.Groups["sig"].Value
    })

    # GeneratedRegex methods must also be static partial methods returning Regex.
    $regexPattern = '(?s)(\[GeneratedRegex(?:Attribute)?\s*\(.*?\)\]\s*)(?<mods>(?:(?:public|internal|private|protected|static|extern|unsafe|new|virtual|override|sealed|partial)\s+)*)(?<sig>(?:[\w:.?<>\[\],*]+\s+)+[A-Za-z_]\w*\s*\([^;{}]*\))'
    $updated = [regex]::Replace($updated, $regexPattern, {
        param($m)
        $mods = $m.Groups["mods"].Value -replace '\bextern\s+', ''
        if ($mods -notmatch '(^|\s)static(\s|$)') { $mods += "static " }
        if ($mods -notmatch '(^|\s)partial(\s|$)') {
            $mods = [regex]::Replace($mods, '\bstatic\b', 'static partial', 1)
        }
        if ($mods -eq $m.Groups["mods"].Value) { return $m.Value }
        $script:regexCount++
        return $m.Groups[1].Value + $mods + $m.Groups["sig"].Value
    })

    if ($updated -cne $source) {
        $relative = $file.FullName.Substring($ProjectDirectory.Length).TrimStart('\')
        $backup = Join-Path $backupRoot $relative
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $backup) | Out-Null
        Copy-Item -LiteralPath $file.FullName -Destination $backup
        Set-Content -LiteralPath $file.FullName -Value $updated -Encoding UTF8 -NoNewline
        $changedFiles++
        $changedTypes += $script:typeCount
        $changedLibraryMethods += $script:libraryCount
        $changedRegexMethods += $script:regexCount
        Write-Host "Patched source: $relative"
    }
}

Write-Host ""
Write-Host "Source-generator repair complete."
Write-Host "Source files scanned: $($files.Count)"
Write-Host "Files changed: $changedFiles"
Write-Host "Containing types changed: $changedTypes"
Write-Host "LibraryImport methods changed: $changedLibraryMethods"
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
    Write-Host "Source changes and backups have been retained."
    exit $buildExit
}
