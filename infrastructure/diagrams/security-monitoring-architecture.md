# Security and monitoring architecture

```mermaid
flowchart TD
    GuardDuty["GuardDuty"] --> Events["EventBridge"]
    Inspector["Inspector v2<br/>manual/org enablement"] --> Events
    Config["AWS Config"] --> Events
    SecurityHub["Security Hub"] --> Events
    CloudTrail["CloudTrail"] --> TrailLogs["Encrypted S3 + CloudWatch Logs"]
    WafEdge["CloudFront WAF<br/>us-east-1"] --> WafLogs["WAF logs + metrics"]
    WafRegional["Optional ALB WAF<br/>ap-southeast-2"] --> WafLogs
    Events --> SecuritySns["Encrypted security SNS"]
    Events --> SecurityLogs["Security event log group"]

    ECS["ECS"] --> CloudWatch["CloudWatch metrics, logs, dashboard"]
    ALB["ALB"] --> CloudWatch
    RDS["RDS"] --> CloudWatch
    CloudFront["CloudFront"] --> CloudWatch
    CodeBuild["CodeBuild"] --> CloudWatch
    Pipeline["CodePipeline"] --> CloudWatch
    CloudWatch --> OperationsSns["Encrypted operations SNS"]
```

AWS Shield Standard is automatically present for supported services. Shield
Advanced is opt-in, disabled by default, and requires an active subscription.
