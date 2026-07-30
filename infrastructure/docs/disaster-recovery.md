# Disaster recovery and rollback

## CloudFormation

- CloudFormation automatically rolls back failed creates and updates unless an
  operator explicitly disables rollback.
- Enable termination protection manually on production bootstrap, network,
  database, ECS, frontend, security, and monitoring stacks.
- Review change sets before updates and inspect stack events immediately after
  a failure.
- Persistent buckets, KMS keys, secrets, log groups, and ECR are retained.
  RDS uses `DeletionPolicy: Snapshot` and `UpdateReplacePolicy: Snapshot`.
- Never delete the bootstrap KMS key while retained resources still use it.

## Backend rollback

1. Find a known-good immutable `sha-<commit>` image in ECR.
2. Register or select the task-definition revision referencing that image.
3. Update the ECS service manually or revert the source commit and let the
   pipeline deploy it.
4. Watch the deployment circuit breaker, ALB target health, ECS events, and
   application logs.

The ECS deployment circuit breaker automatically rolls back a failed deployment.
Database migrations require separate compatibility planning; use expand/contract
migrations so an old application revision can run against the updated schema.

## Database restore

1. Identify an automated backup, manual snapshot, or the final snapshot created
   by CloudFormation deletion.
2. Restore to a new DB instance in the database subnet group.
3. Verify parameter, security-group, KMS, log-export, and backup settings.
4. Update the database stack/application handoff through a controlled change,
   then run smoke tests.
5. Keep the original instance or snapshot until data validation completes.

Deletion protection must be disabled through a reviewed stack update before a
production DB can be removed. CloudFormation's snapshot policy is not a
substitute for testing restores.

## Frontend recovery

S3 versioning retains older object versions. Restore a prior `index.html` and
asset set, then invalidate CloudFront. Alternatively, rerun the pipeline at a
known-good commit. `index.html` uses no-cache headers; hashed assets use
long-lived immutable caching.

## Infrastructure reconstruction

Keep the repository and reviewed parameter files in source control. Recreate
stacks in the documented forward order, restore RDS data, run migrations, and
publish application artifacts. Cross-region certificate, WAF, distribution, and
monitoring handoffs remain manual.

## Safe deletion order

1. Disable source change detection or delete the pipeline stack.
2. Delete edge monitoring, then regional monitoring.
3. Empty/remove frontend content only after recovery requirements are met, then
   delete the frontend stack.
4. Set ECS desired count to zero and delete the ECS stack.
5. Disable RDS deletion protection, confirm a final snapshot, then delete the
   database stack.
6. Delete edge and regional security stacks.
7. Delete the network stack.
8. Delete the bootstrap stack last.
9. Manually review retained buckets, object versions, log groups, ECR images,
   snapshots, secrets, KMS keys, and Route 53/ACM resources.

Stack deletion is not data deletion because persistent resources are retained.

