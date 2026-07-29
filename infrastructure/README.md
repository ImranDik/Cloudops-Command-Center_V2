# CloudOps Command Center V2 infrastructure

Production-style native AWS CloudFormation for the existing Flask/Vite
application. Nothing in this directory deploys resources automatically.
Deployment remains a manual, reviewed operation.

## Architecture

Users reach Route 53 and CloudFront over HTTPS. CloudFront serves the compiled
React application from a private S3 REST origin through Origin Access Control.
Requests under `/api/*` are not cached; required headers, cookies, and query
strings are forwarded to an internet-facing ALB. A CloudFront Function removes
the public `/api` prefix before the ALB forwards to private ECS Fargate tasks.
The existing Gunicorn/Flask application connects to private RDS PostgreSQL using
credentials injected from Secrets Manager.

Security findings flow through EventBridge to SNS and retained CloudWatch logs.
The regional monitoring stack covers ECS, ALB, RDS, logs, CodeBuild, and
CodePipeline. Edge monitoring in `us-east-1` covers CloudFront and its WAF.

See the diagrams:

- [Provisioning](diagrams/provisioning-architecture.md)
- [Runtime](diagrams/runtime-architecture.md)
- [CI/CD](diagrams/cicd-architecture.md)
- [Security and monitoring](diagrams/security-monitoring-architecture.md)

## Repository values discovered

| Item | Existing repository value |
|---|---|
| Backend directory / Docker context | `apps/api` |
| Existing backend Dockerfile | `apps/api/Dockerfile` |
| Container port | `5000` |
| Health endpoint | `/healthcheck` |
| Backend startup command | `gunicorn -b 0.0.0.0:5000 app.main:app` |
| Backend tests | `python -m pytest -q` |
| Frontend directory | `apps/web` |
| Frontend build command | `npm run build` (`tsc -b && vite build`) |
| Frontend check available | `npm run lint`; no test script exists |
| Frontend output directory | `apps/web/dist` |
| API base | `VITE_API_BASE_URL`, default `/api` |
| Local API proxy behavior | Vite rewrites `/api/*` to Flask root routes |
| Database configuration | `DATABASE_URL`, with local SQLite fallback |
| Existing deployment branches | `develop`, `test`, `main` |
| Existing Git remote repository | `ImranDik/Cloudops-Command-Center_V2` |

Repository owner and repository name remain CloudFormation parameters and are
not embedded into templates or parameter examples.

## Deployment-related application changes

The infrastructure work made only the changes required for a clean, secret-safe
PostgreSQL deployment:

- `apps/api/app/config.py` can construct the SQLAlchemy URL from `DB_HOST`,
  `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, and `DB_SSLMODE`. Local
  `DATABASE_URL` and SQLite behavior remain supported.
- `apps/api/app/main.py` no longer writes a potentially credential-bearing
  database URL to logs.
- `apps/api/Dockerfile` copies the existing Alembic migrations so the pipeline's
  one-off migration task can run.
- A migration was added for the existing `tickets` model because no prior
  migration created that table.

No route, port, API base, health check, Docker build context, or Gunicorn command
was replaced.

## Directory structure

```text
infrastructure/
├── bootstrap/bootstrap.yaml
├── network/network.yaml
├── security/security.yaml
├── database/database.yaml
├── ecs/ecs.yaml
├── frontend/frontend.yaml
├── monitoring/monitoring.yaml
├── pipeline/pipeline.yaml
├── parameters/
│   ├── dev/
│   ├── test/
│   └── prod/
├── buildspecs/
│   ├── backend-buildspec.yml
│   ├── frontend-buildspec.yml
│   └── infrastructure-validation-buildspec.yml
├── diagrams/
├── docs/
├── scripts/
│   ├── validate-templates.ps1
│   └── validate-templates.sh
└── README.md
```

Each environment also has `security-edge.json` and `monitoring-edge.json` for
the required `us-east-1` stack instances.

## Stack purposes

| Template | Purpose |
|---|---|
| Bootstrap | KMS, versioned encrypted artifact buckets, secure bucket policies, CloudFormation/CodeBuild/CodePipeline roles, connection handoff |
| Network | 2/3-AZ VPC, public/app/isolated DB subnets, single/per-AZ NAT, flow logs, endpoints, shared security groups |
| Security | Regional GuardDuty/Security Hub/CloudTrail/Config/events/SNS/optional ALB WAF, or edge CloudFront WAF |
| Database | Encrypted private RDS PostgreSQL, generated credentials, backups, logs, monitoring, ECS-only ingress |
| ECS | ECR, Fargate cluster/tasks/service, ALB/TLS, migration task, secrets, logs, circuit breaker, scaling |
| Frontend | Private S3, OAC, CloudFront, `/api/*` origin, security headers, WAF, custom domain and Route 53 |
| Monitoring | Regional dashboard/alarms/events or edge CloudFront/WAF alarms |
| Pipeline | GitHub source, validation, tests, approval, image/migration/ECS deployment, S3 publish, invalidation |

## Environments

- `dev`: two AZs, one NAT, smaller Single-AZ RDS, one ECS task after bootstrap,
  short retention, optional account security services, Price Class 100.
- `test`: moderate sizing, security scanning/config enabled, production-like
  Multi-AZ database where practical, optional approval.
- `prod`: three AZs, NAT per AZ, interface endpoints, Multi-AZ RDS with deletion
  protection and long backups, two or more ECS tasks, long retention, regional
  and edge WAF, manual pipeline approval.

All persistent RDS replacements/deletions create snapshots. Buckets, KMS keys,
ECR, secrets, and key log groups are retained for manual recovery/cleanup.

## Prerequisites

Read [manual-prerequisites.md](docs/manual-prerequisites.md) before creating a
stack. The important manual items are:

- authorized GitHub CodeConnections ARN in `ap-southeast-2`;
- Route 53 hosted-zone ID;
- ALB ACM certificate in `ap-southeast-2`;
- a DNS origin name covered by that ALB certificate (the production sample is
  `api-origin.cloudops.com.au`);
- CloudFront ACM certificate in `us-east-1`;
- `us-east-1` edge WAF ARN/name handoff;
- CloudFront origin-facing managed prefix-list ID;
- optional notification email;
- confirmation that organization tooling does not already own GuardDuty,
  Security Hub, Config, CloudTrail, or Inspector.

## Exact stack order

1. Bootstrap (`ap-southeast-2`)
2. Network (`ap-southeast-2`)
3. Security regional (`ap-southeast-2`)
4. Security edge (`us-east-1`)
5. Database (`ap-southeast-2`)
6. ECS with `BootstrapMode=enabled` (`ap-southeast-2`)
7. Frontend (`ap-southeast-2`)
8. Monitoring regional (`ap-southeast-2`)
9. Monitoring edge (`us-east-1`)
10. Pipeline (`ap-southeast-2`)
11. First pipeline release
12. ECS stack update with `BootstrapMode=disabled` and `ImageTag=<environment>`

The two-phase ECS procedure solves the first-image dependency: ECR and the ECS
service must exist before CodePipeline can build/deploy, but the first service
deployment cannot run an image that has not yet been pushed. Changing
`ImageTag` from `bootstrap` to `dev`, `test`, or `prod` during the activation
update prevents CloudFormation from reverting the pipeline-updated service to a
nonexistent bootstrap image.

Full console steps and optional operator-run CLI examples are in
[deployment-guide.md](docs/deployment-guide.md).

## Parameters and placeholders

Parameter files use CloudFormation CLI array format. They are samples, not
credentials. Replace:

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
- `REPLACE_WITH_NOTIFICATION_EMAIL` or use an empty string
- `REPLACE_WITH_COST_CENTRE`

The production domain sample is `cloudops.com.au`; `DomainName` accepts other
valid DNS names.

## Cross-stack contracts

Regional outputs use export names containing both `ProjectName` and
`Environment`. The shared network security groups prevent an ECS/database
circular dependency, RDS owns its generated secret, and monitoring does not
import the later-created pipeline.

CloudFormation exports cannot cross regions. The CloudFront WAF ARN/name and
CloudFront distribution ID therefore use reviewed parameter-file handoffs
between `us-east-1` and `ap-southeast-2`.

The complete dependency table is in
[stack-dependencies.md](docs/stack-dependencies.md).

## Validation

PowerShell:

```powershell
.\infrastructure\scripts\validate-templates.ps1
```

Bash:

```bash
bash ./infrastructure/scripts/validate-templates.sh
```

These scripts:

- run `cfn-lint` locally;
- parse CloudFormation and buildspec YAML;
- parse and shape-check parameter JSON;
- match regional imports to exports;
- reject public ECS IPs, public RDS, and plaintext master-password properties.

They do not execute AWS commands. AWS-side `validate-template` is shown only as
an optional manual example in the deployment guide.

## CI/CD behavior

The pipeline is instantiated once per environment:

- `develop` → `dev`
- `test` → `test`
- `main` → `prod`

The backend build runs pytest, authenticates to ECR through its IAM role, builds
the existing Dockerfile with the existing context, pushes immutable commit and
environment tags, runs the existing Alembic migrations as a private one-off
Fargate task, and emits `imagedefinitions.json`.

The frontend build runs the available lint check and `npm run build`, publishes
`apps/web/dist`, gives hashed `assets/` one-year immutable caching, gives
`index.html` no-cache/no-store, and invalidates CloudFront. The repository has no
frontend test script, so the pipeline does not invent one.

## API routing decision

The browser already defaults to `/api`, while Flask routes exist at `/login`,
`/users`, `/healthcheck`, and similar root paths. Local Vite rewrites the prefix.
CloudFront cannot remove an origin path by configuration alone, so the frontend
stack uses a small CloudFront Function on `/api/*` to perform the equivalent
rewrite. Authorization, CORS request headers, cookies, and query strings are
forwarded with caching disabled.

The frontend template includes the requested 403/404-to-`index.html` SPA
fallback. CloudFront custom error responses are distribution-wide, so this can
also convert a real API 403/404 response into SPA HTML. Treat that as a known
tradeoff: if preserving API error responses is more important than direct-link
SPA fallback, remove `CustomErrorResponses`; for both behaviors together, use a
separately deployed `us-east-1` Lambda@Edge origin-response function associated
only with the S3 cache behavior.

## Operations, recovery, security, and cost

- [Security architecture](docs/security-architecture.md)
- [Monitoring architecture](docs/monitoring-architecture.md)
- [Disaster recovery](docs/disaster-recovery.md)
- [Cost considerations](docs/cost-considerations.md)

## Assumptions and known limitations

- Primary deployment region is `ap-southeast-2`.
- The lab has at least two AZs; production samples use three.
- PostgreSQL major version 16 and the sample DB instance classes are available
  in the target account/region at deployment time. RDS selects a currently
  available minor release; verify current RDS orderable options before
  production.
- The RDS CA identifier in the template is available in the target region;
  review AWS's active CA rotation guidance before production.
- The application uses the current SQLAlchemy models and Alembic history; future
  schema changes must add migrations.
- `DB_SSLMODE=require` encrypts the database channel but does not perform
  hostname validation. Production teams that require `verify-full` must include
  the current RDS CA bundle in the image and configure psycopg accordingly.
- The current application logs are plain text. Error filters work, but reliable
  authentication-failure metrics need a future structured log event.
- Inspector v2 scanning must be enabled manually or by AWS Organizations because
  native CloudFormation has no account enabler.
- Security services and service-linked roles may be unavailable or already
  organization-managed in lab accounts.
- Edge WAF/monitoring and regional stacks require manual cross-region value
  handoffs.
- The required distribution-wide SPA custom error responses can mask genuine
  `/api/*` 403/404 responses. Validate this behavior against the application's
  API clients before production.
- Legacy CloudFront standard access logging requires an ACL-enabled log bucket;
  cfn-lint reports this deliberate compatibility use as a warning.
- Frontend custom-domain aliases are created only when domain, hosted zone, and
  valid `us-east-1` certificate parameters are all supplied. Otherwise the
  CloudFront default certificate/domain is used for lab access.
