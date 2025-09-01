# Infrastructure and Deployment

## Infrastructure as Code
- **Tool:** AWS CDK 2.115.0
- **Location:** `infrastructure/cdk/`
- **Approach:** Stack-based deployment with environment separation

## Deployment Strategy
- **Strategy:** Blue-Green deployment with canary releases
- **CI/CD Platform:** GitHub Actions
- **Pipeline Configuration:** `.github/workflows/deploy.yml`

## Environments
- **Development:** Local Docker Compose environment with LocalStack
- **Staging:** AWS account with reduced capacity for testing
- **Production:** AWS account with full capacity and redundancy

## Environment Promotion Flow
```
feature/* → develop → staging → main → production
         ↓          ↓         ↓      ↓
      Local      Staging   Canary  Full
```

## Rollback Strategy
- **Primary Method:** Blue-Green instant rollback
- **Trigger Conditions:** Error rate >5%, P95 latency >2s
- **Recovery Time Objective:** <5 minutes
