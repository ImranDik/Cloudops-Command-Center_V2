# Cost considerations

No exact prices are stated because they vary by region, account agreement,
usage, and date. Review the current AWS pricing pages and use AWS Cost Explorer,
Budgets, and cost-allocation tags.

## Primary ongoing cost drivers

| Service | Cost drivers | Development controls |
|---|---|---|
| NAT Gateway | Gateway-hours and processed bytes | One NAT gateway; consider short-lived environments |
| VPC interface endpoints | Endpoint-hours per AZ and data | Disable in dev; keep the free S3 gateway endpoint |
| RDS PostgreSQL | Instance-hours, storage, I/O, backups, Multi-AZ, Performance Insights | `db.t4g.micro`, Single-AZ, small storage, short backups |
| ECS Fargate | vCPU/memory task-seconds and logs | One small task after bootstrap; scale maximum to two |
| ALB | Load-balancer hours and LCUs | Shared application ALB; delete unused environments |
| CloudFront | Requests, transfer, invalidations beyond allowances, access logs | `PriceClass_100`, caching, disable access logs if acceptable |
| WAF | Web ACLs, rules, requests, logs | Keep essential managed/rate rules; avoid duplicate regional WAF in dev |
| GuardDuty | Analyzed events/data sources | Optional in isolated labs; required by production policy |
| Security Hub | Security checks and findings | Disable only when the lab cannot support it |
| Inspector | Images/functions/instances scanned | Enable required ECR coverage; use ECR lifecycle rules |
| AWS Config | Configuration items and rule evaluations | Disable in short-lived dev labs or reduce ephemeral churn |
| CloudTrail | Log storage; data events if added | Management events only in this design; no broad data events |
| CloudWatch | Log ingestion/storage, custom metrics, dashboards, alarms | Shorter retention and controlled application log volume |
| KMS | Customer-managed key-months and API requests | One regional key per environment; edge uses AWS-managed keys |
| S3 | Stored artifacts, versions, logs, requests | Lifecycle and noncurrent-version expiration |
| Route 53 | Hosted zones and DNS queries | Reuse the intended public hosted zone |
| CodeBuild/CodePipeline | Build minutes/compute and pipeline executions | Small compute, supersede dev runs, avoid unnecessary commits |
| Shield Advanced | Subscription and data transfer protections | Disabled by default; Shield Standard remains automatic |

## Recommended profiles

- Development: two AZs, one NAT gateway, no interface endpoints, Single-AZ
  `db.t4g.micro`, one small ECS task, short retention, Price Class 100, optional
  GuardDuty/Security Hub/Config, no regional WAF.
- Test: production-like security controls, moderate sizes, two AZs, controlled
  retention, optional approval.
- Production: three AZs, one NAT per AZ, interface endpoints, Multi-AZ RDS,
  deletion protection, at least two ECS tasks, longer retention, both WAF
  layers, all approved detection services, and manual release approval.

Cost reduction must not introduce public RDS, public ECS task IPs, public S3,
plaintext secrets, or disabled encryption.

