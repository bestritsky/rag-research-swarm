# Source Tree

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
