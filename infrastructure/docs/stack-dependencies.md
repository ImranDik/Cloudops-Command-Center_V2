# Stack dependencies

CloudFormation exports are regional. The edge handoffs in this table are manual
parameters because `us-east-1` exports cannot be imported by an
`ap-southeast-2` stack.

| Stack instance | Imports / parameters received | Source | Important exports | Dependents |
|---|---|---|---|---|
| Bootstrap (regional) | Existing CodeConnections ARN | Manual | KMS key, artifact buckets, deployment role, CodeBuild role, CodePipeline role, connection ARN | Network, regional security, database, ECS, monitoring, pipeline |
| Network (regional) | KMS key | Bootstrap | VPC, VPC CIDR, public/app/database subnets, route tables, ALB SG, ECS task SG | Database, ECS, pipeline |
| Security (regional mode) | KMS key | Bootstrap | Security SNS, optional regional WAF ARN, CloudTrail ARN/bucket, Config bucket | ECS, operations |
| Security (edge mode) | None | Manual `us-east-1` deployment | CloudFront WAF ARN and name | Frontend, dashboards, edge monitoring |
| Database (regional) | VPC, database subnets, ECS task SG, KMS key | Network, bootstrap | Endpoint, port, database name, DB identifier, RDS-managed secret ARN, database SG | ECS, monitoring |
| ECS (regional) | VPC/public/app subnets, shared SGs, DB endpoint/port/name/secret/SG, KMS key, optional regional WAF | Network, database, bootstrap, security | ECR URI, cluster/service/task definitions, ALB names/ARN/DNS, target group, application log group, JWT secret ARN | Frontend, monitoring, pipeline |
| Frontend (regional) | Backend ALB DNS; edge WAF ARN as a parameter | ECS, edge security | S3 bucket, distribution ID/domain, application URL | Monitoring, pipeline |
| Monitoring (regional mode) | ECS/ALB/RDS/frontend identifiers, KMS key | ECS, database, frontend, bootstrap | Dashboard and operations SNS | Pipeline |
| Monitoring (edge mode) | Distribution ID and WAF name as parameters | Frontend, edge security | Edge operations SNS and alarm ARNs | Operators |
| Pipeline (regional) | Connection, artifact/KMS/roles, ECR/ECS/migration/network, frontend bucket/distribution, operations SNS | All prior regional stacks | Pipeline/project names and pipeline ARN | None |

## Circular-dependency resolution

- The network stack owns empty shared ALB and ECS task security groups.
- The database stack imports the ECS group and allows PostgreSQL ingress from it.
- The ECS stack imports the database group and creates the matching ECS egress
  rule. The database never imports an ECS-stack output.
- RDS creates and manages its master secret. ECS imports only the secret ARN.
- WAFs are created before their associations: the optional ALB association is
  in ECS; the CloudFront association is a frontend parameter because it crosses
  regions.
- Monitoring derives predictable pipeline and CodeBuild metric dimensions, so
  monitoring can be deployed before the pipeline without importing it.

## Import/export audit notes

All regional export names follow
`${ProjectName}-${Environment}-<ValueName>`. Edge exports use the same naming
scheme but are consumed manually across regions. Deploy only one stack instance
per project/environment/mode/region combination to avoid export collisions.

