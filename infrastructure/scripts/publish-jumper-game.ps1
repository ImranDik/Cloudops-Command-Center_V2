[CmdletBinding(SupportsShouldProcess, ConfirmImpact = "Medium")]
param(
    [Parameter(Mandatory)]
    [string]$GameBuildDirectory,

    [string]$FrontendStackName = "cloudops-dev-frontend",

    [string]$Region = "ap-southeast-2",

    [string]$FrontendBucketName = "",

    [string]$CloudFrontDistributionId = "",

    [ValidatePattern("^[A-Za-z0-9][A-Za-z0-9/_-]*$")]
    [string]$GamePrefix = "game",

    [string]$Version = "",

    [switch]$SkipInvalidation
)

$ErrorActionPreference = "Stop"

$sourcePath = (Resolve-Path -LiteralPath $GameBuildDirectory).Path
$sourcePathWithSeparator =
    $sourcePath.TrimEnd(
        [IO.Path]::DirectorySeparatorChar,
        [IO.Path]::AltDirectorySeparatorChar
    ) + [IO.Path]::DirectorySeparatorChar
$indexPath = Join-Path $sourcePath "index.html"
if (-not (Test-Path -LiteralPath $indexPath -PathType Leaf)) {
    throw "No index.html was found in $sourcePath."
}
$telemetrySourcePath = Join-Path $PSScriptRoot "..\game\jumper-telemetry.js"
$telemetrySourcePath = [IO.Path]::GetFullPath($telemetrySourcePath)
if (-not (Test-Path -LiteralPath $telemetrySourcePath -PathType Leaf)) {
    throw "No Jumper telemetry bridge was found at $telemetrySourcePath."
}

if ($null -eq (Get-Command aws -ErrorAction SilentlyContinue)) {
    throw "AWS CLI v2 is required. Install it and sign in before publishing."
}

$GamePrefix = $GamePrefix.Trim("/")
if ([string]::IsNullOrWhiteSpace($GamePrefix)) {
    throw "GamePrefix cannot be empty."
}

if (
    [string]::IsNullOrWhiteSpace($FrontendBucketName) -or
    [string]::IsNullOrWhiteSpace($CloudFrontDistributionId)
) {
    Write-Host "Reading frontend bucket and distribution outputs from $FrontendStackName..."
    $outputsJson = & aws cloudformation describe-stacks `
        --stack-name $FrontendStackName `
        --region $Region `
        --query "Stacks[0].Outputs" `
        --output json `
        --no-cli-pager
    if ($LASTEXITCODE -ne 0) {
        throw "Unable to read CloudFormation stack outputs."
    }

    $outputs = $outputsJson | ConvertFrom-Json
    $FrontendBucketName = (
        $outputs |
            Where-Object OutputKey -eq "FrontendBucketName" |
            Select-Object -First 1
    ).OutputValue
    $CloudFrontDistributionId = (
        $outputs |
            Where-Object OutputKey -eq "CloudFrontDistributionId" |
            Select-Object -First 1
    ).OutputValue
}

if (
    [string]::IsNullOrWhiteSpace($FrontendBucketName) -or
    [string]::IsNullOrWhiteSpace($CloudFrontDistributionId)
) {
    throw "FrontendBucketName and CloudFrontDistributionId are required."
}

if ([string]::IsNullOrWhiteSpace($Version)) {
    $Version = (Get-Date).ToUniversalTime().ToString("yyyyMMdd-HHmmss")
}

$stagingPath = Join-Path ([IO.Path]::GetTempPath()) "jumper-publish-$([guid]::NewGuid().ToString('N'))"
$utf8WithoutBom = [Text.UTF8Encoding]::new($false)
$assetRootPattern = "(?<![A-Za-z0-9._~!`$&()*+,;=:@%/-])/assets/"
$faviconPattern = "(?<![A-Za-z0-9._~!`$&()*+,;=:@%/-])/favicon\.svg"
$iconsPattern = "(?<![A-Za-z0-9._~!`$&()*+,;=:@%/-])/icons\.svg"
$dracoRemotePath = "https://www.gstatic.com/draco/versioned/decoders/1.5.5/"
$dracoLocalPath = "/$GamePrefix/draco/"
$patchedRelativePaths = [Collections.Generic.List[string]]::new()
$requiresDraco = $false

try {
    New-Item -ItemType Directory -Path $stagingPath -WhatIf:$false | Out-Null

    $textFiles = Get-ChildItem -LiteralPath $sourcePath -Recurse -File |
        Where-Object { $_.Extension -in @(".html", ".js", ".css") }

    foreach ($file in $textFiles) {
        $content = [IO.File]::ReadAllText($file.FullName)
        if ($content.Contains($dracoRemotePath)) {
            $requiresDraco = $true
        }

        $patched = [regex]::Replace(
            $content,
            $assetRootPattern,
            "/$GamePrefix/assets/"
        )
        $patched = [regex]::Replace(
            $patched,
            $faviconPattern,
            "/$GamePrefix/favicon.svg"
        )
        $patched = [regex]::Replace(
            $patched,
            $iconsPattern,
            "/$GamePrefix/icons.svg"
        )
        $patched = $patched.Replace($dracoRemotePath, $dracoLocalPath)

        if ($patched -ne $content) {
            if (
                -not $file.FullName.StartsWith(
                    $sourcePathWithSeparator,
                    [StringComparison]::OrdinalIgnoreCase
                )
            ) {
                throw "Game file is outside the build directory: $($file.FullName)"
            }
            $relativePath = $file.FullName.Substring(
                $sourcePathWithSeparator.Length
            )
            $relativeS3Path = $relativePath.Replace("\", "/")
            $targetPath = Join-Path $stagingPath $relativePath
            $targetDirectory = Split-Path -Parent $targetPath
            New-Item `
                -ItemType Directory `
                -Path $targetDirectory `
                -Force `
                -WhatIf:$false |
                Out-Null
            [IO.File]::WriteAllText($targetPath, $patched, $utf8WithoutBom)
            $patchedRelativePaths.Add($relativeS3Path)
        }
    }

    $stagedIndexPath = Join-Path $stagingPath "index.html"
    if (-not (Test-Path -LiteralPath $stagedIndexPath -PathType Leaf)) {
        throw "index.html did not contain a root asset path that could be rebased."
    }

    $telemetryFileName = "jumper-telemetry.js"
    $telemetryScriptPath = "/$GamePrefix/$telemetryFileName"
    $stagedIndex = [IO.File]::ReadAllText($stagedIndexPath)
    if (-not $stagedIndex.Contains($telemetryScriptPath)) {
        $telemetryScriptTag =
            "    <script src=`"$telemetryScriptPath`"></script>`r`n"
        if (-not $stagedIndex.Contains("</body>")) {
            throw "The Jumper index does not contain a closing body tag."
        }
        $stagedIndex = $stagedIndex.Replace(
            "</body>",
            "$telemetryScriptTag  </body>"
        )
        [IO.File]::WriteAllText(
            $stagedIndexPath,
            $stagedIndex,
            $utf8WithoutBom
        )
    }
    Copy-Item `
        -LiteralPath $telemetrySourcePath `
        -Destination (Join-Path $stagingPath $telemetryFileName) `
        -Force `
        -WhatIf:$false

    if ($requiresDraco) {
        $dracoDirectory = Join-Path $stagingPath "draco"
        New-Item `
            -ItemType Directory `
            -Path $dracoDirectory `
            -Force `
            -WhatIf:$false |
            Out-Null
        foreach ($decoderFile in @(
            "draco_decoder.js",
            "draco_decoder.wasm",
            "draco_wasm_wrapper.js"
        )) {
            Write-Host "Downloading local Draco decoder: $decoderFile"
            Invoke-WebRequest `
                -Uri "$dracoRemotePath$decoderFile" `
                -OutFile (Join-Path $dracoDirectory $decoderFile) `
                -UseBasicParsing
        }
    }

    $manifest = [ordered]@{
        name = "Jumper 3D"
        version = $Version
        entryPoint = "/$GamePrefix/index.html"
        publishedAt = (Get-Date).ToUniversalTime().ToString("o")
    }
    $manifestPath = Join-Path $stagingPath "game-manifest.json"
    [IO.File]::WriteAllText(
        $manifestPath,
        ($manifest | ConvertTo-Json),
        $utf8WithoutBom
    )

    $destination = "s3://$FrontendBucketName/$GamePrefix/"
    Write-Host "Publishing $sourcePath to $destination"

    $sourceSyncArguments = @(
        "s3", "sync", "$sourcePath/", $destination,
        "--delete",
        "--cache-control", "public,max-age=86400",
        "--exclude", "game-manifest.json",
        "--exclude", "draco/*"
    )
    foreach ($relativePath in $patchedRelativePaths) {
        $sourceSyncArguments += @("--exclude", $relativePath)
    }

    if ($PSCmdlet.ShouldProcess($destination, "Synchronize Jumper game assets")) {
        & aws @sourceSyncArguments
        if ($LASTEXITCODE -ne 0) {
            throw "Game asset synchronization failed."
        }

        & aws s3 sync "$stagingPath/" $destination `
            --exclude "index.html" `
            --exclude "game-manifest.json" `
            --cache-control "public,max-age=31536000,immutable"
        if ($LASTEXITCODE -ne 0) {
            throw "Patched game asset upload failed."
        }

        & aws s3 cp $stagedIndexPath "${destination}index.html" `
            --content-type "text/html; charset=utf-8" `
            --cache-control "no-cache,no-store,must-revalidate"
        if ($LASTEXITCODE -ne 0) {
            throw "Game index upload failed."
        }

        & aws s3 cp $manifestPath "${destination}game-manifest.json" `
            --content-type "application/json" `
            --cache-control "no-cache,no-store,must-revalidate"
        if ($LASTEXITCODE -ne 0) {
            throw "Game manifest upload failed."
        }
    }

    if (
        -not $SkipInvalidation -and
        $PSCmdlet.ShouldProcess(
            $CloudFrontDistributionId,
            "Invalidate /$GamePrefix/*"
        )
    ) {
        & aws cloudfront create-invalidation `
            --distribution-id $CloudFrontDistributionId `
            --paths "/$GamePrefix/*" `
            --no-cli-pager
        if ($LASTEXITCODE -ne 0) {
            throw "CloudFront invalidation failed."
        }
    }

    Write-Host "Jumper 3D version $Version is available at /$GamePrefix/index.html."
} finally {
    $resolvedTempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
    $resolvedStagingPath = [IO.Path]::GetFullPath($stagingPath)
    if (
        $resolvedStagingPath.StartsWith(
            $resolvedTempRoot,
            [StringComparison]::OrdinalIgnoreCase
        ) -and
        (Test-Path -LiteralPath $resolvedStagingPath)
    ) {
        Remove-Item `
            -LiteralPath $resolvedStagingPath `
            -Recurse `
            -Force `
            -WhatIf:$false
    }
}
