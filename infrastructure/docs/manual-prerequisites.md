# Manual prerequisites

## AWS account and regions

- Use `ap-southeast-2` for the bootstrap, network, regional security, database,
  ECS, frontend, regional monitoring, and pipeline stacks.
- Use `us-east-1` for the edge-mode security and edge-mode monitoring stack
  instances.
- Confirm the lab account permits IAM roles, KMS keys, VPC/NAT resources, RDS,
  ECS, CloudFront, WAF, CodeBuild, CodePipeline, CloudTrail, Config, GuardDuty,
  Security Hub, SNS, SQS, EventBridge, and Route 53 changes.
- Check service quotas for VPCs, Elastic IP addresses, NAT gateways, interface
  endpoints, ALBs, Fargate tasks, CloudFront distributions, WAF capacity, KMS
  keys, and IAM roles.
- Decide whether CloudFormation will use the bootstrap deployment role. If an
  organizational permissions boundary is mandatory, supply its ARN when
  deploying the bootstrap stack.

## Certificates and DNS

1. Create or identify the Route 53 public hosted zone. `cloudops.com.au` is the
   sample production domain, not a template restriction.
2. Choose an ALB origin hostname, such as `api-origin.cloudops.com.au`, and
   request an ACM certificate in `ap-southeast-2` that covers it.
3. Request a separate ACM certificate in `us-east-1` for the CloudFront aliases,
   including `cloudops.com.au` and `www.cloudops.com.au` when the `www` alias is
   enabled.
4. Create ACM DNS validation records in the hosted zone and wait for both
   certificates to reach `Issued`.
5. Copy the regional certificate ARN, origin hostname, and hosted-zone ID into
   the ECS parameter file. The ECS stack creates the Route 53 alias to the ALB.
6. Copy the `us-east-1` certificate ARN and hosted-zone ID into the frontend
   parameter file.

CloudFormation in `ap-southeast-2` cannot create or import a certificate from
`us-east-1`. The templates intentionally accept both ARNs as parameters.

## GitHub CodeConnections

1. In the AWS console, create a GitHub CodeConnections connection in
   `ap-southeast-2`.
2. Complete the GitHub application installation and OAuth authorization in the
   console.
3. Wait until the connection status is `Available`.
4. Put the ARN into each environment's `bootstrap.json`.
5. Replace the GitHub owner/repository placeholders in `pipeline.json`.

The templates do not create or authorize OAuth connections.

## ALB origin restriction

Find the regional ID of the AWS-managed prefix list named
`com.amazonaws.global.cloudfront.origin-facing` and set
`CloudFrontOriginFacingPrefixListId` in the ECS parameters. Until supplied, the
template's documented lab fallback permits Internet ingress to the ALB listener.
The optional regional WAF still provides layer-7 defense, but the prefix list is
the preferred network control.

## Security services

- Inspector v2 has no native CloudFormation resource that enables account
  scanning. Enable ECR scanning types manually or through AWS Organizations;
  the EventBridge rule will then route Inspector findings.
- If GuardDuty, Security Hub, AWS Config, or CloudTrail is already managed by
  Control Tower, an organization administrator, or another stack, leave its
  `Enable*` parameter false and integrate with the existing service.
- Security Hub standards depend on AWS Config. In accounts where Security Hub
  creates/manages its own Config integration, coordinate ownership before
  enabling both resources from this stack.
- Shield Standard is automatic. Do not deploy `ShieldAdvancedProtection` unless
  the account already has a Shield Advanced subscription and the intended
  protected resource ARN is known.

## Replacement values

Replace every applicable placeholder before deployment:

- `REPLACE_WITH_CONNECTION_ARN`
- `REPLACE_WITH_GITHUB_OWNER`
- `REPLACE_WITH_GITHUB_REPOSITORY`
- `REPLACE_WITH_HOSTED_ZONE_ID`
- `REPLACE_WITH_CLOUDFRONT_CERTIFICATE_ARN`
- `REPLACE_WITH_ALB_CERTIFICATE_ARN`
- `REPLACE_WITH_CLOUDFRONT_PREFIX_LIST_ID`
- `REPLACE_WITH_CLOUDFRONT_WAF_ARN`
- `REPLACE_WITH_CLOUDFRONT_WAF_NAME`
- `REPLACE_WITH_CLOUDFRONT_DISTRIBUTION_ID`
- `REPLACE_WITH_NOTIFICATION_EMAIL` or remove the email value
- `REPLACE_WITH_COST_CENTRE`

No password, token, access key, or secret value belongs in a parameter file.
