# Manual deployment guide

This guide contains commands for an operator to run manually. The repository
validation scripts do not call AWS.

## 1. Validate locally

PowerShell:

```powershell
python -m pip install cfn-lint
.\infrastructure\scripts\validate-templates.ps1
```

Bash:

```bash
python -m pip install cfn-lint
bash ./infrastructure/scripts/validate-templates.sh
```

`cfn-lint` warnings can be made fatal with `-IncludeWarnings` in PowerShell or
`INCLUDE_WARNINGS=true` in Bash. No validation script creates, updates, or
deletes AWS resources.

If an operator wants AWS-side syntax validation, they may manually run:

```bash
aws cloudformation validate-template \
  --region ap-southeast-2 \
  --template-body file://infrastructure/network/network.yaml
```

## 2. Prepare parameters

Copy the desired environment files to a review location and replace all
placeholders. Do not insert credentials or secret values. Verify that
`ProjectName` and `Environment` are identical across every stack instance.

## 3. Create change sets or stacks in the console

For each item in the order below:

1. Open CloudFormation in the specified region.
2. For a new stack, choose **Create stack → With new resources (standard)**.
   For a later update, open the existing stack and choose **Create change set**.
3. Upload the corresponding YAML file.
4. Enter parameters from the environment JSON.
5. Add stack tags.
6. Acknowledge `CAPABILITY_NAMED_IAM` where IAM roles are present.
7. Review the change set, especially IAM, security groups, deletion policies,
   replacement actions, and estimated resource costs.
8. Execute manually and wait for `CREATE_COMPLETE` or `UPDATE_COMPLETE`.

## 4. Exact deployment order

1. `bootstrap-<env>` — `ap-southeast-2`,
   `bootstrap/bootstrap.yaml`.
2. `network-<env>` — `ap-southeast-2`, `network/network.yaml`.
3. `security-<env>` — `ap-southeast-2`, `security/security.yaml` with
   `DeploymentMode=regional`.
4. `security-edge-<env>` — `us-east-1`, the same security template with
   `DeploymentMode=edge`.
5. `database-<env>` — `ap-southeast-2`, `database/database.yaml`.
6. `ecs-<env>` — `ap-southeast-2`, `ecs/ecs.yaml` with
   `BootstrapMode=enabled`. This creates the ECR repository and ECS service at
   desired count zero, avoiding a missing-image failure.
7. Copy the edge security outputs (`CloudFrontWebAclArn` and name) into the
   frontend/monitoring parameter files.
8. `frontend-<env>` — `ap-southeast-2`, `frontend/frontend.yaml`.
9. `monitoring-<env>` — `ap-southeast-2`, `monitoring/monitoring.yaml` with
   `DeploymentMode=regional`.
10. Copy the frontend distribution ID and edge WAF name into
    `monitoring-edge.json`.
11. `monitoring-edge-<env>` — `us-east-1`, the same monitoring template with
    `DeploymentMode=edge`.
12. `pipeline-<env>` — `ap-southeast-2`, `pipeline/pipeline.yaml`.
13. Manually release or start the first pipeline execution. It builds/pushes the
    environment-tagged image, runs the migration task, deploys ECS, publishes
    frontend assets, and invalidates CloudFront.
14. Update `ecs-<env>` with `BootstrapMode=disabled` **and** change `ImageTag`
    from `bootstrap` to the environment tag (`dev`, `test`, or `prod`). That
    mutable tag was populated by the first pipeline run. The environment's
    configured desired/minimum count and autoscaling policies then take effect.

For a production deployment, do not execute steps 6-14 until the ALB
certificate, CloudFront certificate, hosted zone, prefix-list ID, edge WAF ARN,
and CodeConnections authorization are complete.

## Optional manual CLI examples

The following is an example only:

```bash
aws cloudformation create-stack \
  --region ap-southeast-2 \
  --stack-name cloudops-command-center-dev-network \
  --template-body file://infrastructure/network/network.yaml \
  --parameters file://infrastructure/parameters/dev/network.json \
  --capabilities CAPABILITY_NAMED_IAM \
  --on-failure ROLLBACK
```

For updates, create and review a change set instead of applying an opaque
update:

```bash
aws cloudformation create-change-set \
  --region ap-southeast-2 \
  --stack-name cloudops-command-center-dev-network \
  --change-set-name reviewed-update-001 \
  --change-set-type UPDATE \
  --template-body file://infrastructure/network/network.yaml \
  --parameters file://infrastructure/parameters/dev/network.json \
  --capabilities CAPABILITY_NAMED_IAM
```

## Stack events and rollback troubleshooting

1. Open the stack **Events** tab and locate the first `CREATE_FAILED` or
   `UPDATE_FAILED`, not only the final rollback message.
2. Check account/region service availability, quotas, IAM permissions,
   organization SCPs, resource-name collisions, existing security-service
   ownership, certificate region/status, and missing cross-stack exports.
3. For `UPDATE_ROLLBACK_FAILED`, correct the external cause, then manually use
   **Continue update rollback**. Skip resources only as a last resort because it
   creates drift.
4. Run drift detection after emergency manual changes.

## Updating safely

- Run local validation.
- Review a change set.
- Snapshot/backup stateful resources.
- Use backward-compatible DB migrations.
- Update source stacks before dependent stacks when an export changes.
- Watch ECS circuit-breaker events, target health, alarms, and logs.

## Optional: connect CloudOps Guide to OpenAI

CloudOps Guide works immediately in verified local-knowledge mode. To enable
remote AI answers, keep the API key on the backend:

1. Open **AWS Secrets Manager** in **Asia Pacific (Sydney) /
   ap-southeast-2**.
2. Choose **Store a new secret** and **Other type of secret**.
3. Use the **Plaintext** view and enter only the OpenAI API key. Do not use a
   JSON object and do not put the key in a parameter file.
4. Name the secret, for example
   `cloudops-command-center/dev/openai-api-key`, and create it.
5. Copy the secret ARN.
6. Update the `cloudops-command-center-dev-ecs` stack with
   `infrastructure/ecs/ecs.yaml`.
7. Set **OpenAIApiKeySecretArn** to the copied ARN and leave
   **OpenAIModel** as `gpt-5-mini`.
8. Review and apply the change set. ECS creates a new task definition revision
   and injects the key only into the backend container.

Leave **OpenAIApiKeySecretArn** empty if local-knowledge mode is preferred.

## Publishing the Jumper 3D game

The Jumper build is approximately 1 GiB and must not be committed to this
repository. It is published under `/game/` in the existing private frontend S3
bucket and served by the existing CloudFront distribution.

Before publishing, merge the launcher changes and let the frontend pipeline
finish. The frontend buildspec deliberately excludes `game/*` from its root
`--delete`, so later dashboard deployments preserve the game.

### 1. Update the frontend CloudFormation stack

The game uses a Web Worker and WebAssembly for 3D model decoding. In the AWS
console:

1. Open **CloudFormation** in **Asia Pacific (Sydney) / ap-southeast-2**.
2. Open the `cloudops-dev-frontend` stack.
3. Choose **Update → Replace current template**.
4. Upload `infrastructure/frontend/frontend.yaml` from this repository.
5. On **Specify stack details**, keep every existing value except
   **ContentSecurityPolicy**. Replace that field with the value from
   `infrastructure/parameters/dev/frontend.json`. This explicit change is
   required because CloudFormation otherwise preserves the parameter's old
   value during an update.
6. Choose **Next** through the remaining pages, review the change set, and
   submit the update.
7. Wait for `UPDATE_COMPLETE`.

### 2. Recover the game build from the local backup branch

Keep the old OneDrive repository until this export succeeds. From PowerShell,
run these commands from the clean repository root:

```powershell
$oldRepository = "C:\Users\ImranDik\OneDrive - LEAP\Documents\cloudops-command-center_V2"
$gameExport = "C:\Users\ImranDik\Downloads\jumper-game-recovered"

.\infrastructure\scripts\export-jumper-game.ps1 `
  -SourceRepository $oldRepository `
  -DestinationDirectory $gameExport
```

The deployable folder will be:

```text
C:\Users\ImranDik\Downloads\jumper-game-recovered\dist
```

The export script refuses to write into a non-empty destination. If that folder
already exists, choose a new empty folder instead of deleting files
automatically.

### 3. Publish the recovered build

Install AWS CLI v2 and sign in to the account that owns the frontend stack.
The identity needs permission to read CloudFormation stack outputs, synchronize
objects in the frontend bucket, and create a CloudFront invalidation.

Preview the operation without changing AWS:

```powershell
.\infrastructure\scripts\publish-jumper-game.ps1 `
  -GameBuildDirectory "$gameExport\dist" `
  -FrontendStackName "cloudops-dev-frontend" `
  -WhatIf
```

Publish the game:

```powershell
.\infrastructure\scripts\publish-jumper-game.ps1 `
  -GameBuildDirectory "$gameExport\dist" `
  -FrontendStackName "cloudops-dev-frontend" `
  -Version "dev-2026-07-29"
```

The publisher reads `FrontendBucketName` and `CloudFrontDistributionId` from
the stack outputs, rebases the compiled game from `/assets/` to
`/game/assets/`, downloads the Draco decoder into `/game/draco/`, uploads the
files, injects the CloudOps gameplay telemetry bridge, writes
`/game/game-manifest.json`, and invalidates `/game/*`. The bridge reads the
real Jumper completion screen and submits the level name, elapsed time, final
score, and earned coins through the signed-in launcher.

### 4. Verify in the AWS console and browser

1. Open **CloudFormation → Stacks →
   cloudops-dev-frontend → Outputs** and copy
   `ApplicationUrl`.
2. Open `<ApplicationUrl>/game/game-manifest.json`. It should show
   `"name": "Jumper 3D"`.
3. Open the application, sign in, then choose **GameOps → Game Launcher**.
4. The game should load in the page. Use **Open in new tab** for a separate
   browser tab.
5. Complete a course and confirm the game says **Saved to GameOps analytics**.
6. Open the Game Launcher **Analytics** page and confirm the real course name,
   time, score, coins, and leaderboard rank are present.

## Deleting safely

Follow the reverse order in
[disaster-recovery.md](disaster-recovery.md). Empty buckets only after retention
and recovery approval. Disable RDS deletion protection through CloudFormation
and confirm the final snapshot. Retained resources require an explicit later
cleanup decision.
