# Monitoring architecture

## Regional monitoring

The `ap-southeast-2` monitoring stack creates:

- an encrypted operational SNS topic and optional email subscription;
- a CloudWatch dashboard for ECS CPU/memory/task count, ALB requests/latency/
  4xx/5xx/health, RDS CPU/storage/connections/memory, CloudFront requests/error
  rate, WAF blocks, CodeBuild outcomes, and pipeline duration/failures;
- alarms for ECS CPU/memory, no healthy ALB targets, ALB 5xx/latency, RDS
  CPU/storage/memory, CodeBuild failures, and pipeline failures;
- EventBridge routing for ECS deployment/task failures, pipeline failures, and
  CodeBuild failures;
- an RDS event subscription;
- log metric filters for `ERROR`, `Unhandled exception`, and
  `authentication failed`.

The authentication filter is only as useful as the application log text. The
current auth routes do not emit a structured authentication-failure event, so
this filter is a forward-compatible signal rather than a guaranteed metric.

## Edge monitoring

CloudFront metrics exist in `us-east-1`. Deploy the same template in edge mode
there, passing:

- the CloudFront distribution ID from the frontend output;
- the CloudFront web ACL name from the edge security output;
- an optional notification email.

That stack creates the CloudFront total-error-rate alarm, a WAF blocked-request
alarm, and an edge SNS topic. A regional CloudWatch alarm cannot reference an
edge metric; this split avoids an invalid dimension/region configuration.

## Alarm operation

- Missing metrics are treated as `notBreaching`, avoiding false alarms before
  traffic or before the pipeline exists.
- During the initial ECS bootstrap deployment, the service desired count is
  zero. `HealthyHostCount` has no data and does not alarm.
- Tune thresholds from observed baselines rather than copying production values
  blindly.
- Confirm every email subscription from the message sent by SNS.
- Use dashboard and alarm links from stack outputs, then inspect the associated
  log group, ECS service events, ALB target health, or RDS events.

## Log retention

Retention is parameterized by stack and environment. Deleting a stack does not
automatically remove retained log groups. Review retained data and KMS-key
dependencies before attempting cleanup.
