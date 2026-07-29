[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [string]$SourceRepository,

    [Parameter(Mandatory)]
    [string]$DestinationDirectory,

    [string]$SourceRef = "backup/CLOUDOPS-008-before-cleanup"
)

$ErrorActionPreference = "Stop"

$repositoryPath = (Resolve-Path -LiteralPath $SourceRepository).Path
$destinationPath = [IO.Path]::GetFullPath($DestinationDirectory)
$archivePath = Join-Path ([IO.Path]::GetTempPath()) "jumper-game-$([guid]::NewGuid().ToString('N')).tar"

& git -C $repositoryPath rev-parse --is-inside-work-tree *> $null
if ($LASTEXITCODE -ne 0) {
    throw "$repositoryPath is not a Git working tree."
}

& git -C $repositoryPath cat-file -e "${SourceRef}:dist/index.html"
if ($LASTEXITCODE -ne 0) {
    throw "The ref '$SourceRef' does not contain dist/index.html."
}

if (Test-Path -LiteralPath $destinationPath) {
    $existingItems = @(Get-ChildItem -LiteralPath $destinationPath -Force)
    if ($existingItems.Count -gt 0) {
        throw "Destination must be empty: $destinationPath"
    }
} else {
    New-Item -ItemType Directory -Path $destinationPath | Out-Null
}

if ($null -eq (Get-Command tar -ErrorAction SilentlyContinue)) {
    throw "tar is required. It is included with current Windows versions."
}

try {
    Write-Host "Exporting dist/ from $SourceRef. The game is about 1 GiB, so this can take several minutes..."
    & git -C $repositoryPath archive --format=tar --output=$archivePath $SourceRef dist
    if ($LASTEXITCODE -ne 0) {
        throw "git archive failed with exit code $LASTEXITCODE."
    }

    & tar -xf $archivePath -C $destinationPath
    if ($LASTEXITCODE -ne 0) {
        throw "tar extraction failed with exit code $LASTEXITCODE."
    }

    $gameBuildPath = Join-Path $destinationPath "dist"
    $indexPath = Join-Path $gameBuildPath "index.html"
    if (-not (Test-Path -LiteralPath $indexPath -PathType Leaf)) {
        throw "Export completed without the expected dist/index.html."
    }

    $files = @(Get-ChildItem -LiteralPath $gameBuildPath -Recurse -File)
    $size = ($files | Measure-Object -Property Length -Sum).Sum

    Write-Host "Exported $($files.Count) files ($([math]::Round($size / 1GB, 3)) GiB)."
    Write-Host "GameBuildDirectory: $gameBuildPath"
} finally {
    if (Test-Path -LiteralPath $archivePath -PathType Leaf) {
        Remove-Item -LiteralPath $archivePath -Force
    }
}
