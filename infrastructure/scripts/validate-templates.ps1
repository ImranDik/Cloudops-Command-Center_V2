[CmdletBinding()]
param(
    [switch]$IncludeWarnings
)

$ErrorActionPreference = "Stop"
$infrastructureRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$templateFiles = Get-ChildItem -LiteralPath $infrastructureRoot -Recurse -File |
    Where-Object {
        $_.Extension -in @(".yaml", ".yml") -and
        $_.FullName -notlike "*\buildspecs\*"
    }
$yamlFiles = Get-ChildItem -LiteralPath $infrastructureRoot -Recurse -File |
    Where-Object { $_.Extension -in @(".yaml", ".yml") }
$parameterFiles = Get-ChildItem -LiteralPath (Join-Path $infrastructureRoot "parameters") -Recurse -Filter "*.json" -File

if (-not $templateFiles) {
    throw "No CloudFormation templates found under $infrastructureRoot."
}

$cfnLintCommand = Get-Command cfn-lint -ErrorAction SilentlyContinue
$cfnLintPath = if ($null -ne $cfnLintCommand) {
    $cfnLintCommand.Source
} else {
    $pythonScriptsDirectory = & python -c "import sysconfig; print(sysconfig.get_path('scripts'))"
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($pythonScriptsDirectory)) {
        throw "Unable to locate Python's scripts directory."
    }

    $launcherNames = if ($IsWindows -or $env:OS -eq "Windows_NT") {
        @("cfn-lint.exe", "cfn-lint")
    } else {
        @("cfn-lint")
    }
    $launcher = $launcherNames |
        ForEach-Object { Join-Path $pythonScriptsDirectory $_ } |
        Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } |
        Select-Object -First 1

    if ([string]::IsNullOrWhiteSpace($launcher)) {
        throw "cfn-lint is required. Install it locally with: python -m pip install cfn-lint"
    }
    $launcher
}

$lintArguments = @()
if ($IncludeWarnings) {
    $lintArguments += @("--non-zero-exit-code", "warning")
} else {
    $lintArguments += @("--non-zero-exit-code", "error")
}
$lintArguments += $templateFiles.FullName

Write-Host "Running cfn-lint against $($templateFiles.Count) templates..."
& $cfnLintPath @lintArguments
if ($LASTEXITCODE -ne 0) {
    throw "cfn-lint failed with exit code $LASTEXITCODE."
}

Write-Host "Parsing $($yamlFiles.Count) YAML files..."
@'
import sys
from pathlib import Path
import yaml

for name in sys.argv[1:]:
    path = Path(name)
    with path.open(encoding="utf-8") as stream:
        list(yaml.compose_all(stream))
print(f"Parsed {len(sys.argv) - 1} YAML files.")
'@ | python - @($yamlFiles.FullName)
if ($LASTEXITCODE -ne 0) {
    throw "YAML parsing failed."
}

Write-Host "Validating $($parameterFiles.Count) parameter files..."
foreach ($file in $parameterFiles) {
    $entries = Get-Content -Raw -LiteralPath $file.FullName | ConvertFrom-Json
    if ($entries -isnot [System.Array]) {
        throw "$($file.FullName): top-level JSON value must be an array."
    }
    foreach ($entry in $entries) {
        $properties = @($entry.PSObject.Properties.Name | Sort-Object)
        if (($properties -join ",") -ne "ParameterKey,ParameterValue") {
            throw "$($file.FullName): each entry must contain only ParameterKey and ParameterValue."
        }
    }
}

@'
import json
import re
import sys
from pathlib import Path
from cfnlint.decode import decode

root = Path(sys.argv[1])
lookup = {
    name: root / name / f"{name}.yaml"
    for name in ("bootstrap", "network", "database", "ecs", "frontend", "pipeline")
}
lookup.update({
    "security": root / "security" / "security.yaml",
    "security-edge": root / "security" / "security.yaml",
    "monitoring": root / "monitoring" / "monitoring.yaml",
    "monitoring-edge": root / "monitoring" / "monitoring.yaml",
})
cache = {}

for path in sorted((root / "parameters").rglob("*.json")):
    template_key = path.stem
    if template_key not in lookup:
        raise ValueError(f"{path}: no template mapping")
    if template_key not in cache:
        template, errors = decode(lookup[template_key])
        if errors:
            raise ValueError(errors)
        cache[template_key] = template["Parameters"]

    definitions = cache[template_key]
    entries = json.loads(path.read_text(encoding="utf-8"))
    keys = [entry["ParameterKey"] for entry in entries]
    if len(keys) != len(set(keys)):
        raise ValueError(f"{path}: duplicate parameter keys")
    unknown = set(keys) - set(definitions)
    if unknown:
        raise ValueError(f"{path}: unknown parameters {sorted(unknown)}")
    missing = {
        name for name, definition in definitions.items()
        if "Default" not in definition
    } - set(keys)
    if missing:
        raise ValueError(f"{path}: missing required parameters {sorted(missing)}")

    for entry in entries:
        name = entry["ParameterKey"]
        value = entry["ParameterValue"]
        definition = definitions[name]
        allowed = [str(item) for item in definition.get("AllowedValues", [])]
        if allowed and value not in allowed:
            raise ValueError(f"{path}: {name} is not an allowed value")
        pattern = definition.get("AllowedPattern")
        if pattern and not re.fullmatch(str(pattern), value):
            raise ValueError(f"{path}: {name} does not match AllowedPattern")
        if "MinLength" in definition and len(value) < int(definition["MinLength"]):
            raise ValueError(f"{path}: {name} is shorter than MinLength")
        if "MaxLength" in definition and len(value) > int(definition["MaxLength"]):
            raise ValueError(f"{path}: {name} is longer than MaxLength")
        if definition.get("Type") == "Number":
            number = float(value)
            if "MinValue" in definition and number < float(definition["MinValue"]):
                raise ValueError(f"{path}: {name} is below MinValue")
            if "MaxValue" in definition and number > float(definition["MaxValue"]):
                raise ValueError(f"{path}: {name} is above MaxValue")

print("Parameter files match their template contracts.")
'@ | python - $infrastructureRoot
if ($LASTEXITCODE -ne 0) {
    throw "Parameter-to-template contract validation failed."
}

$allTemplateText = ($templateFiles | ForEach-Object {
    Get-Content -Raw -LiteralPath $_.FullName
}) -join "`n"

$forbiddenPatterns = @{
    "public ECS task IP assignment" = "AssignPublicIp:\s+ENABLED"
    "public RDS instance" = "PubliclyAccessible:\s+true"
    "public S3 read ACL" = "AccessControl:\s+PublicRead"
    "plaintext master password" = "(?m)^\s*MasterUserPassword:"
}
foreach ($item in $forbiddenPatterns.GetEnumerator()) {
    if ($allTemplateText -match $item.Value) {
        throw "Found forbidden configuration: $($item.Key)."
    }
}

$exportNames = [regex]::Matches(
    $allTemplateText,
    'Name:\s+!Sub\s+"?\$\{ProjectName\}-\$\{Environment\}-([A-Za-z0-9]+)"?'
) | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
$importNames = [regex]::Matches(
    $allTemplateText,
    'Fn::ImportValue:\s+!Sub\s+"?\$\{ProjectName\}-\$\{Environment\}-([A-Za-z0-9]+)"?'
) | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique

$missingExports = @($importNames | Where-Object { $_ -notin $exportNames })
if ($missingExports) {
    throw "Imports without matching regional exports: $($missingExports -join ', ')."
}

Write-Host "Local validation passed."
Write-Host "No AWS command was executed."
