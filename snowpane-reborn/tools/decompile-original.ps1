param(
    [Parameter(Mandatory = $true)]
    [string]$InputDirectory,
    [string]$OutputDirectory = (Join-Path (Get-Location) "snowpane-decompiled")
)

$ErrorActionPreference = "Stop"

$mainDll = Join-Path $InputDirectory "Schneefenster.dll"
$coreDll = Join-Path $InputDirectory "Schneefenster.Core.dll"
$mainPdb = Join-Path $InputDirectory "Schneefenster.pdb"
$corePdb = Join-Path $InputDirectory "Schneefenster.Core.pdb"

foreach ($path in @($mainDll, $coreDll, $mainPdb, $corePdb)) {
    if (-not (Test-Path $path)) {
        throw "Required original package file is missing: $path"
    }
}

$dotnet = Get-Command dotnet -ErrorAction SilentlyContinue
if (-not $dotnet) {
    throw "The .NET SDK is not installed. Install the .NET 10 SDK, reopen PowerShell, and run this script again."
}

$toolDirectory = Join-Path $OutputDirectory ".tools"
New-Item -ItemType Directory -Force -Path $toolDirectory | Out-Null
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null

Write-Host "Installing the ILSpy command-line decompiler..."
dotnet tool install --tool-path $toolDirectory ilspycmd

$ilspy = Join-Path $toolDirectory "ilspycmd.exe"
if (-not (Test-Path $ilspy)) {
    $ilspy = Join-Path $toolDirectory "ilspycmd"
}
if (-not (Test-Path $ilspy)) {
    throw "ILSpy command-line tool was not found after installation."
}

$mainOutput = Join-Path $OutputDirectory "Schneefenster"
$coreOutput = Join-Path $OutputDirectory "Schneefenster.Core"

Write-Host "Exporting main application project..."
& $ilspy -p --nested-directories -r $InputDirectory -o $mainOutput $mainDll
if ($LASTEXITCODE -ne 0) {
    throw "Main assembly decompilation failed with exit code $LASTEXITCODE"
}

Write-Host "Exporting core library project..."
& $ilspy -p --nested-directories -r $InputDirectory -o $coreOutput $coreDll
if ($LASTEXITCODE -ne 0) {
    throw "Core assembly decompilation failed with exit code $LASTEXITCODE"
}

Write-Host "Exporting PDB diagnostics..."
& $ilspy --dump-pdb $mainDll 2>&1 | Out-File -Encoding utf8 (Join-Path $OutputDirectory "Schneefenster-pdb.txt")
& $ilspy --dump-pdb $coreDll 2>&1 | Out-File -Encoding utf8 (Join-Path $OutputDirectory "Schneefenster.Core-pdb.txt")

Write-Host "Decompilation finished."
Write-Host "Review both exported projects before attempting a build."
Write-Host "Output: $OutputDirectory"
