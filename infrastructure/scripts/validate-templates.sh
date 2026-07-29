#!/usr/bin/env bash
set -euo pipefail

infrastructure_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
include_warnings="${INCLUDE_WARNINGS:-false}"

if ! command -v cfn-lint >/dev/null 2>&1; then
  echo "cfn-lint is required. Install it locally with: python -m pip install cfn-lint" >&2
  exit 1
fi

mapfile -d '' template_files < <(
  find "${infrastructure_root}" -type f \
    \( -name '*.yaml' -o -name '*.yml' \) \
    ! -path '*/buildspecs/*' -print0
)
mapfile -d '' yaml_files < <(
  find "${infrastructure_root}" -type f \
    \( -name '*.yaml' -o -name '*.yml' \) -print0
)
mapfile -d '' parameter_files < <(
  find "${infrastructure_root}/parameters" -type f -name '*.json' -print0
)

if [[ "${#template_files[@]}" -eq 0 ]]; then
  echo "No CloudFormation templates found under ${infrastructure_root}." >&2
  exit 1
fi

lint_level="error"
if [[ "${include_warnings}" == "true" ]]; then
  lint_level="warning"
fi

echo "Running cfn-lint against ${#template_files[@]} templates..."
cfn-lint --non-zero-exit-code "${lint_level}" "${template_files[@]}"

python - "${yaml_files[@]}" <<'PY'
import sys
from pathlib import Path
import yaml

for name in sys.argv[1:]:
    with Path(name).open(encoding="utf-8") as stream:
        list(yaml.compose_all(stream))
print(f"Parsed {len(sys.argv) - 1} YAML files.")
PY

python - "${parameter_files[@]}" <<'PY'
import json
import sys
from pathlib import Path

for name in sys.argv[1:]:
    path = Path(name)
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, list):
        raise ValueError(f"{path}: top-level value must be a list")
    for index, entry in enumerate(value):
        if not isinstance(entry, dict):
            raise ValueError(f"{path}[{index}]: expected an object")
        if set(entry) != {"ParameterKey", "ParameterValue"}:
            raise ValueError(
                f"{path}[{index}]: expected only ParameterKey and ParameterValue"
            )
print(f"Validated {len(sys.argv) - 1} parameter files.")
PY

python - "${infrastructure_root}" <<'PY'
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
PY

if grep -REn \
  'AssignPublicIp:[[:space:]]+ENABLED|PubliclyAccessible:[[:space:]]+true|^[[:space:]]*MasterUserPassword:' \
  "${infrastructure_root}" \
  --include='*.yaml' --include='*.yml'; then
  echo "A forbidden public-runtime or plaintext-password setting was found." >&2
  exit 1
fi

python - "${template_files[@]}" <<'PY'
import re
import sys
from pathlib import Path

text = "\n".join(Path(name).read_text(encoding="utf-8") for name in sys.argv[1:])
exports = set(re.findall(
    r'Name:\s+!Sub\s+"?\$\{ProjectName\}-\$\{Environment\}-([A-Za-z0-9]+)"?',
    text,
))
imports = set(re.findall(
    r'Fn::ImportValue:\s+!Sub\s+"?\$\{ProjectName\}-\$\{Environment\}-([A-Za-z0-9]+)"?',
    text,
))
missing = sorted(imports - exports)
if missing:
    raise ValueError(f"Imports without matching regional exports: {', '.join(missing)}")
print(f"Matched {len(imports)} imported names to regional exports.")
PY

echo "Local validation passed."
echo "No AWS command was executed."
