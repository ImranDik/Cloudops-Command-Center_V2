# CI/CD architecture

```mermaid
flowchart LR
    GitHub["GitHub<br/>develop / test / main"] --> Source["CodePipeline source<br/>CodeConnections"]
    Source --> Validate["Infrastructure validation<br/>cfn-lint + JSON"]
    Validate --> Tests["Backend pytest<br/>Frontend lint"]
    Tests --> Approval{"Manual approval?<br/>prod by default"}
    Approval --> BuildApi["Backend CodeBuild"]
    BuildApi --> ECR["ECR<br/>commit + environment tags"]
    ECR --> Migration["One-off ECS migration task"]
    Migration --> DeployApi["ECS standard deploy<br/>imagedefinitions.json"]
    DeployApi --> BuildWeb["Frontend CodeBuild"]
    BuildWeb --> S3["S3 asset publish<br/>cache-aware headers"]
    S3 --> Invalidation["CloudFront invalidation"]
```

The pipeline stack is deployed once per environment:

| Branch | Environment | Default approval |
|---|---|---|
| `develop` | `dev` | No |
| `test` | `test` | Optional |
| `main` | `prod` | Yes |

