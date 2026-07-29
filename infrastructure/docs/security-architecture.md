# Security architecture

## Identity and secrets

- CloudFormation, CodePipeline, CodeBuild, ECS execution, ECS task, Config,
  CloudTrail logging, VPC flow logging, and RDS monitoring use separate roles.
- No `AdministratorAccess` or `PowerUserAccess` managed policy is attached.
- The CloudFormation deployment role lists only services used by this design.
  Many service `Create*`, `Describe*`, and registration APIs do not support
  resource-level permissions, so its provisioning statement uses
  `Resource: "*"`. Apply an organizational permissions boundary where possible.
- `ecr:GetAuthorizationToken`, ECS task-definition registration/description,
  ECS Exec `ssmmessages` channel actions, and selected provisioning APIs also
  require wildcard resources; these are called out inline in the templates.
- RDS generates the master password and stores it in an RDS-managed Secrets
  Manager secret encrypted by the bootstrap KMS key.
- ECS injects only the `username` and `password` JSON fields as secret
  environment variables. Host, port, and database name are non-secret values.
- A separate generated Secrets Manager secret supplies `JWT_SECRET_KEY`.
- Secret values are absent from templates, parameter files, outputs, metadata,
  and buildspecs.

## Network controls

- The ALB is the only VPC application component in public subnets.
- ECS tasks have `AssignPublicIp: DISABLED` and run in private application
  subnets.
- RDS runs in isolated database subnets whose route tables have no Internet or
  NAT default route.
- The database security group accepts PostgreSQL only from the shared ECS task
  security group.
- The task group accepts application traffic only from the ALB group.
- The ALB should accept traffic only from the AWS-managed CloudFront
  origin-facing prefix list. A `0.0.0.0/0` listener fallback is present solely
  when no prefix-list ID is supplied for lab setup.
- Interface endpoints for ECR API/Docker, CloudWatch Logs, Secrets Manager, and
  KMS are optional because they add hourly and data-processing costs. The S3
  gateway endpoint is enabled in the samples.

## Encryption

- Customer-managed KMS: artifacts, pipeline artifacts, RDS storage and secret,
  ECR, application secret, regional log groups, SNS, CloudTrail, and Config.
- SSE-S3: frontend assets and ALB/CloudFront access-log buckets where service
  delivery compatibility is simpler than cross-stack key-policy mutation.
- TLS: CloudFront viewers are redirected or restricted to HTTPS. Production
  CloudFront-to-ALB uses HTTPS and an `ap-southeast-2` certificate. RDS clients
  request `sslmode=require`.

## WAF and DDoS

- The `us-east-1` `CLOUDFRONT` web ACL uses AWS Common, Known Bad Inputs, SQLi,
  and IP Reputation managed rule groups plus an IP rate limit.
- The optional `REGIONAL` web ACL applies the same defense-in-depth controls to
  the ALB.
- Authorization and Cookie fields are redacted from WAF logs.
- CloudFront-scope WAF must be created in `us-east-1`; a regional export cannot
  be imported across regions, so its ARN is a frontend parameter.
- Shield Standard is automatically included for CloudFront, Route 53, and ALB
  where supported. Shield Advanced is off by default and should be used only
  after subscription and cost review.

## Detection and notification

GuardDuty, Security Hub, Inspector findings, and Config non-compliance events
flow through EventBridge to an encrypted SNS topic and a retained log group.
Failed EventBridge deliveries go to an encrypted SQS dead-letter queue.
CloudTrail records multi-region management events and global-service events with
log-file validation, encrypted S3 delivery, and CloudWatch Logs integration.

## Account ownership limitations

Security services are often organization-owned. Duplicate GuardDuty detectors,
Security Hub hubs/standards, Config recorders, or CloudTrail names cause stack
failures. Disable the corresponding resources and integrate with the existing
organization controls instead of attempting to take ownership.

