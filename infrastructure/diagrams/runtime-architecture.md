# Runtime architecture

```mermaid
flowchart TD
    User["User"] --> DNS["Route 53 alias"]
    DNS --> CF["CloudFront + edge WAF + ACM HTTPS"]
    CF -->|"Default behavior"| S3["Private S3 frontend bucket<br/>Origin Access Control"]
    CF -->|"/api/* (prefix removed at edge)"| ALB["Public Application Load Balancer"]
    ALB --> ECS["ECS Fargate service<br/>private application subnets"]
    ECS --> Flask["Flask / Gunicorn :5000"]
    Flask --> RDS["RDS PostgreSQL<br/>isolated database subnets"]
    ECS -.-> Secrets["Secrets Manager<br/>DB username/password + JWT secret"]
    CF -.-> Headers["Response headers policy<br/>CSP, HSTS, frame/referrer controls"]
```

The browser uses the existing relative API base `/api`. A CloudFront Function
removes that prefix before forwarding to the existing Flask routes, so the
application route structure is unchanged.

