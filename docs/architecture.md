# 10-Expert Parallel Research Swarm Architecture Document

## Introduction

This document outlines the overall project architecture for the 10-Expert Parallel Research Swarm, including backend systems, shared services, and non-UI specific concerns. Its primary goal is to serve as the guiding architectural blueprint for AI-driven development, ensuring consistency and adherence to chosen patterns and technologies.

**Relationship to Frontend Architecture:**
If the project includes a significant user interface, a separate Frontend Architecture Document will detail the frontend-specific design and MUST be used in conjunction with this document. Core technology stack choices documented herein (see "Tech Stack") are definitive for the entire project, including any frontend components.

### Starter Template or Existing Project
**Decision:** N/A - Building from scratch for maximum flexibility in implementing the distributed agent architecture.

### Change Log
| Date | Version | Description | Author |
|------|---------|-------------|---------|
| 2024-12-31 | 1.0 | Initial Architecture Creation | Architect |

## High Level Architecture

### Technical Summary
The 10-Expert Parallel Research Swarm employs a distributed, event-driven architecture with specialized agents orchestrated through an async task graph. The system uses vector similarity routing for intelligent query distribution, implements parallel execution with rate limiting, and synthesizes results through weighted voting mechanisms. Core technologies include a message queue for agent coordination, vector database for semantic operations, and cloud-native services for scalability. This architecture directly supports the PRD goals of comprehensive research discovery through parallel specialized expertise while maintaining cost efficiency and observability.

### High Level Overview
1. **Architectural Style:** Event-Driven Microservices with Async Task Orchestration
2. **Repository Structure:** Monorepo (supporting phased delivery and shared components)
3. **Service Architecture:** Microservices within a monorepo, each expert agent as an independent service
4. **Primary Data Flow:** Query → Classifier/Router → Parallel Agent Execution → Voting/Ranking → Synthesis → Result
5. **Key Architectural Decisions:**
   - Async-first design for parallel execution efficiency
   - Vector DB for semantic caching and routing
   - Event sourcing for agent coordination
   - Circuit breakers for external API resilience
   - Hierarchical result aggregation for quality

### High Level Project Diagram
```mermaid
graph TB
    Client[Client API] --> QC[Query Classifier/Router]
    QC --> VDB[(Vector DB)]
    QC --> Cache[(Semantic Cache)]
    
    QC --> Queue[Task Queue/Orchestrator]
    
    Queue --> EA1[Academic Research Agent]
    Queue --> EA2[Open Source Agent]
    Queue --> EA3[Patent Analysis Agent]
    Queue --> EA4[International Tech Agent]
    Queue --> EA5[Conference Agent]
    Queue --> EA6[Educational Agent]
    Queue --> EA7[Standards Agent]
    Queue --> EA8[Community Agent]
    Queue --> EA9[Dataset Agent]
    Queue --> EA10[Meta-Analysis Agent]
    
    EA1 --> VR[Voting & Ranking Engine]
    EA2 --> VR
    EA3 --> VR
    EA4 --> VR
    EA5 --> VR
    EA6 --> VR
    EA7 --> VR
    EA8 --> VR
    EA9 --> VR
    EA10 --> VR
    
    VR --> RS[Result Synthesis]
    RS --> QA[QA Module]
    QA --> Client
    
    Monitor[Observability Platform] -.-> Queue
    Monitor -.-> VR
    Monitor -.-> RS
```

### Architectural and Design Patterns
- **Event-Driven Architecture:** Using message queues for agent coordination - *Rationale:* Enables true parallel execution and resilience to individual agent failures
- **Repository Pattern:** Abstract data access for each agent's source interactions - *Rationale:* Allows testing and swapping of data sources without agent logic changes
- **Circuit Breaker Pattern:** Protect against cascading failures from external APIs - *Rationale:* Essential for maintaining system stability with 10+ external dependencies
- **Saga Pattern:** Coordinate multi-agent workflows - *Rationale:* Manages distributed transactions across agents with compensation logic
- **CQRS:** Separate query classification from result synthesis - *Rationale:* Optimizes read/write paths for different performance characteristics
- **Strategy Pattern:** Pluggable voting and ranking algorithms - *Rationale:* Enables experimentation with different consensus mechanisms

## Tech Stack

### Cloud Infrastructure
- **Provider:** AWS (with cloud-agnostic design)
- **Key Services:** Lambda, SQS, DynamoDB, S3, CloudWatch
- **Deployment Regions:** us-east-1 (primary), us-west-2 (DR)

### Technology Stack Table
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

## Data Models

### Query
**Purpose:** Represents incoming research queries

**Key Attributes:**
- id: UUID - Unique query identifier
- text: String - Original query text
- embedding: Vector - Query vector embedding
- complexity: Float - Calculated complexity score
- userId: UUID - Requesting user
- timestamp: DateTime - Query submission time

**Relationships:**
- Has many AgentTasks
- Has one QueryResult

### AgentTask
**Purpose:** Tracks individual agent execution for a query

**Key Attributes:**
- id: UUID - Task identifier
- queryId: UUID - Parent query
- agentType: Enum - Which expert agent
- status: Enum - pending|running|completed|failed
- startTime: DateTime - Execution start
- endTime: DateTime - Execution end
- retryCount: Integer - Number of retries

**Relationships:**
- Belongs to Query
- Has many AgentResults

### AgentResult
**Purpose:** Results from individual agent execution

**Key Attributes:**
- id: UUID - Result identifier
- taskId: UUID - Parent task
- content: JSON - Structured result data
- relevanceScore: Float - Agent-calculated relevance
- authorityScore: Float - Source authority metric
- citations: Array - Source references

**Relationships:**
- Belongs to AgentTask
- Contributes to VotingResult

### VotingResult
**Purpose:** Aggregated voting outcomes

**Key Attributes:**
- queryId: UUID - Parent query
- method: Enum - Voting algorithm used
- scores: JSON - Multi-dimensional scores
- rankings: Array - Ordered results
- confidence: Float - Overall confidence

**Relationships:**
- Belongs to Query
- Aggregates AgentResults

## Components

### Query Classifier/Router
**Responsibility:** Analyze incoming queries, generate embeddings, route to appropriate agents

**Key Interfaces:**
- POST /classify - Accept query, return routing decision
- GET /agents/capabilities - List agent capabilities

**Dependencies:** Vector DB, Semantic Cache

**Technology Stack:** NestJS service, OpenAI embeddings, Pinecone vector search

### Task Orchestrator
**Responsibility:** Manage parallel agent execution, handle retries, track progress

**Key Interfaces:**
- Message consumer from SQS
- Progress webhooks for monitoring

**Dependencies:** Message Queue, All Expert Agents

**Technology Stack:** NestJS service, AWS SQS, Bull queue management

### Expert Agent Base
**Responsibility:** Common functionality for all agents (retry, rate limiting, metrics)

**Key Interfaces:**
- Abstract execute() method
- Metrics emission interface

**Dependencies:** External APIs (varies by agent)

**Technology Stack:** NestJS base class, Axios for HTTP, Circuit breaker library

### Academic Research Agent
**Responsibility:** Search and analyze academic papers from ArXiv, Scholar

**Key Interfaces:**
- ArXiv API integration
- Scholar scraping interface

**Dependencies:** ArXiv API, Google Scholar

**Technology Stack:** Puppeteer for scraping, PDF parsing libraries

### Voting & Ranking Engine
**Responsibility:** Aggregate results, apply voting algorithms, rank findings

**Key Interfaces:**
- POST /vote - Submit results for voting
- GET /rankings - Retrieve ranked results

**Dependencies:** All Agent Results

**Technology Stack:** NestJS service, custom voting algorithms

### Result Synthesis Service
**Responsibility:** Deduplicate, resolve conflicts, generate summaries

**Key Interfaces:**
- POST /synthesize - Process voting results
- GET /summary - Retrieve hierarchical summary

**Dependencies:** Voting Engine, QA Module

**Technology Stack:** NestJS service, LangChain for summarization

## Core Workflows

```mermaid
sequenceDiagram
    participant C as Client
    participant QC as Query Classifier
    participant TO as Task Orchestrator
    participant A1 as Agent 1
    participant A2 as Agent 2
    participant VR as Voting Engine
    participant RS as Result Synthesis
    
    C->>QC: Submit Query
    QC->>QC: Generate Embedding
    QC->>QC: Check Semantic Cache
    alt Cache Hit
        QC-->>C: Return Cached Result
    else Cache Miss
        QC->>TO: Route to Agents
        par Agent 1 Execution
            TO->>A1: Execute Task
            A1->>A1: Search Sources
            A1-->>TO: Return Results
        and Agent 2 Execution
            TO->>A2: Execute Task
            A2->>A2: Search Sources
            A2-->>TO: Return Results
        end
        TO->>VR: Submit All Results
        VR->>VR: Apply Voting Algorithm
        VR->>RS: Send Ranked Results
        RS->>RS: Dedup & Synthesize
        RS-->>C: Return Final Result
    end
```

## Database Schema

### DynamoDB Tables

#### Queries Table
```json
{
  "TableName": "Queries",
  "PartitionKey": "queryId",
  "SortKey": "timestamp",
  "Attributes": {
    "queryId": "String",
    "timestamp": "Number",
    "userId": "String",
    "text": "String",
    "complexity": "Number",
    "status": "String"
  },
  "GlobalSecondaryIndex": {
    "UserIndex": {
      "PartitionKey": "userId",
      "SortKey": "timestamp"
    }
  }
}
```

#### AgentTasks Table
```json
{
  "TableName": "AgentTasks",
  "PartitionKey": "queryId",
  "SortKey": "taskId",
  "Attributes": {
    "taskId": "String",
    "queryId": "String",
    "agentType": "String",
    "status": "String",
    "startTime": "Number",
    "endTime": "Number",
    "retryCount": "Number"
  }
}
```

#### Results Table
```json
{
  "TableName": "Results",
  "PartitionKey": "queryId",
  "SortKey": "resultId",
  "Attributes": {
    "resultId": "String",
    "queryId": "String",
    "taskId": "String",
    "content": "Map",
    "scores": "Map",
    "citations": "List"
  }
}
```

### Redis Cache Schema
```
Cache Key Pattern: query:{embedding_hash}
TTL: 3600 seconds (1 hour)
Value: JSON stringified result
```

### Pinecone Vector Index
```
Index Name: query-embeddings
Dimensions: 1536 (OpenAI ada-002)
Metric: Cosine similarity
Metadata: queryId, timestamp, userId
```

## Source Tree

```
research-swarm/
├── packages/
│   ├── core/                      # Shared libraries and types
│   │   ├── src/
│   │   │   ├── types/            # TypeScript interfaces
│   │   │   ├── utils/            # Common utilities
│   │   │   └── constants/        # Shared constants
│   │   └── package.json
│   │
│   ├── query-classifier/          # Query classification service
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   ├── services/
│   │   │   └── main.ts
│   │   └── package.json
│   │
│   ├── orchestrator/              # Task orchestration service
│   │   ├── src/
│   │   │   ├── queues/
│   │   │   ├── workers/
│   │   │   └── main.ts
│   │   └── package.json
│   │
│   ├── agents/                    # All expert agents
│   │   ├── base/                # Base agent class
│   │   ├── academic/            # Academic research agent
│   │   ├── opensource/          # Open source agent
│   │   ├── patent/              # Patent analysis agent
│   │   ├── international/       # International tech agent
│   │   ├── conference/          # Conference agent
│   │   ├── educational/         # Educational resources agent
│   │   ├── standards/           # Standards & docs agent
│   │   ├── community/           # Community innovation agent
│   │   ├── dataset/             # Dataset discovery agent
│   │   └── meta-analysis/       # Meta-analysis agent
│   │
│   ├── voting/                    # Voting & ranking engine
│   │   ├── src/
│   │   │   ├── algorithms/
│   │   │   ├── services/
│   │   │   └── main.ts
│   │   └── package.json
│   │
│   ├── synthesis/                 # Result synthesis service
│   │   ├── src/
│   │   │   ├── deduplication/
│   │   │   ├── summarization/
│   │   │   └── main.ts
│   │   └── package.json
│   │
│   └── api-gateway/              # API Gateway service
│       ├── src/
│       │   ├── routes/
│       │   ├── middleware/
│       │   └── main.ts
│       └── package.json
│
├── infrastructure/                # IaC definitions
│   ├── cdk/
│   │   ├── lib/
│   │   ├── bin/
│   │   └── cdk.json
│   └── docker/
│       └── Dockerfile
│
├── scripts/                       # Build and deployment scripts
│   ├── build.sh
│   ├── deploy.sh
│   └── test.sh
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── deploy.yml
│
├── package.json                   # Root package.json with workspaces
├── tsconfig.json                 # TypeScript configuration
├── .eslintrc.js                  # ESLint configuration
└── docker-compose.yml            # Local development setup
```

## Infrastructure and Deployment

### Infrastructure as Code
- **Tool:** AWS CDK 2.115.0
- **Location:** `infrastructure/cdk/`
- **Approach:** Stack-based deployment with environment separation

### Deployment Strategy
- **Strategy:** Blue-Green deployment with canary releases
- **CI/CD Platform:** GitHub Actions
- **Pipeline Configuration:** `.github/workflows/deploy.yml`

### Environments
- **Development:** Local Docker Compose environment with LocalStack
- **Staging:** AWS account with reduced capacity for testing
- **Production:** AWS account with full capacity and redundancy

### Environment Promotion Flow
```
feature/* → develop → staging → main → production
         ↓          ↓         ↓      ↓
      Local      Staging   Canary  Full
```

### Rollback Strategy
- **Primary Method:** Blue-Green instant rollback
- **Trigger Conditions:** Error rate >5%, P95 latency >2s
- **Recovery Time Objective:** <5 minutes

## Error Handling Strategy

### General Approach
- **Error Model:** Typed exceptions with error codes
- **Exception Hierarchy:** BaseError → DomainError → SpecificError
- **Error Propagation:** Bubble to service boundary, convert to API response

### Logging Standards
- **Library:** Winston 3.11.0
- **Format:** JSON structured logging
- **Levels:** error, warn, info, debug, trace
- **Required Context:**
  - Correlation ID: UUID per request
  - Service Context: service name, version
  - User Context: userId (hashed), tenantId

### Error Handling Patterns

#### External API Errors
- **Retry Policy:** Exponential backoff, 3 retries max
- **Circuit Breaker:** Open at 50% error rate over 10 requests
- **Timeout Configuration:** 30s for searches, 5s for metadata
- **Error Translation:** Map external errors to internal error codes

#### Business Logic Errors
- **Custom Exceptions:** ValidationError, ResourceNotFound, QuotaExceeded
- **User-Facing Errors:** Sanitized messages, no internal details
- **Error Codes:** SWARM-XXXX format (e.g., SWARM-1001)

#### Data Consistency
- **Transaction Strategy:** Saga pattern for distributed transactions
- **Compensation Logic:** Reverse operations on failure
- **Idempotency:** Request ID based deduplication

## Coding Standards

### Core Standards
- **Languages & Runtimes:** TypeScript 5.3.3, Node.js 20.11.0
- **Style & Linting:** ESLint with Airbnb config, Prettier
- **Test Organization:** `*.spec.ts` alongside source files

### Naming Conventions
| Element | Convention | Example |
|---------|------------|---------|
| Classes | PascalCase | `QueryClassifier` |
| Interfaces | PascalCase with I prefix | `IAgentResult` |
| Functions | camelCase | `processQuery` |
| Constants | UPPER_SNAKE_CASE | `MAX_RETRIES` |

### Critical Rules
- **No Console Logging:** Use Winston logger service only
- **API Response Wrapper:** All responses use `ApiResponse<T>` type
- **Repository Pattern:** Database access only through repository classes
- **Environment Variables:** Access only through config service
- **Error Handling:** Never swallow errors silently
- **Async/Await:** No raw promises, always use async/await

## Test Strategy and Standards

### Testing Philosophy
- **Approach:** Test-Driven Development (TDD)
- **Coverage Goals:** 80% minimum, 90% for critical paths
- **Test Pyramid:** 70% unit, 20% integration, 10% E2E

### Test Types and Organization

#### Unit Tests
- **Framework:** Jest 29.7.0
- **File Convention:** `*.spec.ts` in same directory
- **Location:** Alongside source files
- **Mocking Library:** Jest mocks, ts-mockito
- **Coverage Requirement:** 80% minimum

**AI Agent Requirements:**
- Generate tests for all public methods
- Cover edge cases and error conditions
- Follow AAA pattern (Arrange, Act, Assert)
- Mock all external dependencies

#### Integration Tests
- **Scope:** Service boundaries, database operations
- **Location:** `__tests__/integration/`
- **Test Infrastructure:**
  - **Database:** DynamoDB Local for testing
  - **Message Queue:** ElasticMQ for SQS testing
  - **External APIs:** WireMock for stubbing

#### End-to-End Tests
- **Framework:** Supertest 6.3.3
- **Scope:** Complete query flows
- **Environment:** Docker Compose test environment
- **Test Data:** Seed data scripts

### Test Data Management
- **Strategy:** Factory pattern for test data generation
- **Fixtures:** `__fixtures__/` directory
- **Factories:** `@packages/core/testing/factories`
- **Cleanup:** Automatic cleanup after each test

### Continuous Testing
- **CI Integration:** Run on every PR, block merge on failure
- **Performance Tests:** Lighthouse CI for API performance
- **Security Tests:** npm audit, OWASP dependency check

## Security

### Input Validation
- **Validation Library:** class-validator 0.14.0
- **Validation Location:** Controller layer before processing
- **Required Rules:**
  - All external inputs MUST be validated
  - Validation at API boundary before processing
  - Whitelist approach preferred over blacklist

### Authentication & Authorization
- **Auth Method:** JWT with refresh tokens
- **Session Management:** Redis session store
- **Required Patterns:**
  - Bearer token in Authorization header
  - Role-based access control (RBAC)

### Secrets Management
- **Development:** .env files with dotenv
- **Production:** AWS Secrets Manager
- **Code Requirements:**
  - NEVER hardcode secrets
  - Access via configuration service only
  - No secrets in logs or error messages

### API Security
- **Rate Limiting:** 100 requests per minute per user
- **CORS Policy:** Whitelist specific origins
- **Security Headers:** Helmet.js defaults
- **HTTPS Enforcement:** TLS 1.2+ only

### Data Protection
- **Encryption at Rest:** AWS DynamoDB encryption
- **Encryption in Transit:** TLS for all connections
- **PII Handling:** Hash user IDs, no PII in logs
- **Logging Restrictions:** No passwords, tokens, or keys

### Dependency Security
- **Scanning Tool:** npm audit, Snyk
- **Update Policy:** Weekly security updates
- **Approval Process:** Security review for new dependencies

### Security Testing
- **SAST Tool:** SonarQube
- **DAST Tool:** OWASP ZAP
- **Penetration Testing:** Quarterly third-party assessment

## Next Steps

For all projects:
- Review with Product Owner
- Begin story implementation with Dev agent
- Set up infrastructure with DevOps agent

### Development Prompt
Begin implementing Epic 1 stories starting with project setup and base infrastructure. Focus on establishing the monorepo structure, message queue system, and base agent framework as these are foundational for all other components.