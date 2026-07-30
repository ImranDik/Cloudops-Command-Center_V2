# Provisioning architecture

```mermaid
flowchart LR
    Developer["Developer / reviewer"] --> GitHub["GitHub repository"]
    GitHub --> Templates["Native CloudFormation templates"]
    Templates --> Manual["Manual stack deployment"]
    Manual --> CFN["AWS CloudFormation"]
    CFN --> Bootstrap["Bootstrap"]
    Bootstrap --> Network["Network"]
    Network --> SecurityRegional["Security (ap-southeast-2)"]
    Bootstrap --> SecurityEdge["Edge security (us-east-1)"]
    SecurityRegional --> Database["Database"]
    Network --> Database
    Database --> ECS["ECS backend"]
    SecurityRegional --> ECS
    ECS --> Frontend["Frontend"]
    SecurityEdge --> Frontend
    Frontend --> MonitoringRegional["Monitoring (ap-southeast-2)"]
    Frontend --> MonitoringEdge["Edge monitoring (us-east-1)"]
    MonitoringRegional --> Pipeline["CI/CD pipeline"]
```

No template is deployed by repository validation. Cross-region values such as
the CloudFront WAF ARN are copied manually because CloudFormation exports are
regional.

