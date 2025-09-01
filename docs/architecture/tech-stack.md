# Tech Stack

## Cloud Infrastructure
- **Provider:** AWS (with cloud-agnostic design)
- **Key Services:** Lambda, SQS, DynamoDB, S3, CloudWatch
- **Deployment Regions:** us-east-1 (primary), us-west-2 (DR)

## Technology Stack Table
| Category | Technology | Version | Purpose | Rationale |
|----------|------------|---------|---------|-----------|
| **Language** | TypeScript | 5.3.3 | Primary development language | Strong typing, excellent tooling, team familiarity |
| **Runtime** | Node.js | 20.11.0 | JavaScript runtime | LTS version, stable performance, wide ecosystem |
| **Framework** | NestJS | 10.3.2 | Microservices framework | Enterprise-ready, good DI, microservices support |
| **Message Queue** | AWS SQS | Latest | Agent orchestration | Managed service, auto-scaling, dead letter queues |
| **Vector DB** | Pinecone | Latest | Semantic operations | Best-in-class performance, managed service |
| **Cache** | Redis | 7.2.3 | Semantic caching | Fast, supports complex data structures |
| **Database** | DynamoDB | Latest | Agent metadata & results | Serverless, auto-scaling, low latency |
| **Container** | Docker | 24.0.7 | Containerization | Standard tooling, multi-stage builds |
| **Orchestration** | AWS ECS | Latest | Container orchestration | Managed service, auto-scaling, Fargate support |
| **API Gateway** | AWS API Gateway | Latest | API management | Rate limiting, auth, monitoring built-in |
| **Monitoring** | DataDog | Latest | Observability | Comprehensive APM, distributed tracing |
| **IaC** | AWS CDK | 2.115.0 | Infrastructure as Code | TypeScript native, high-level constructs |
| **Testing** | Jest | 29.7.0 | Testing framework | Fast, good TS support, extensive ecosystem |
| **CI/CD** | GitHub Actions | Latest | Pipeline automation | Native GitHub integration, matrix builds |
