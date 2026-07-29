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

## Deleting safely

Follow the reverse order in
[disaster-recovery.md](disaster-recovery.md). Empty buckets only after retention
and recovery approval. Disable RDS deletion protection through CloudFormation
and confirm the final snapshot. Retained resources require an explicit later
cleanup decision.
