# 🌟 Multi-Level RAG Research Swarm System

A sophisticated multi-agent research system with recursive deep-dive capabilities. Features 10 specialized AI agents working in parallel with configurable multi-phase searching (1-10 levels) for comprehensive research results.

## 🚀 Quick Start

### Prerequisites
- Node.js 20.11.0 or higher
- Docker Desktop
- npm 10.0.0 or higher

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd bmadsearch1
```

2. **Copy environment variables**
```bash
cp .env.example .env
```

3. **Start the system**

**Windows:**
```bash
start-dev.bat
```

**Mac/Linux:**
```bash
chmod +x start-dev.sh
./start-dev.sh
```

This will:
- Start all Docker services (Redis, PostgreSQL, LocalStack, etc.)
- Install dependencies
- Build all packages
- Start the application

## 🚀 RAG Research Features

### Multi-Level Search System
```bash
# Single-phase search (default)
npx ts-node run-multilevel-rag.ts

# Two-phase deep-dive (100 searches in phase 2)
npx ts-node run-multilevel-rag.ts --phases 2

# Three-phase ultra-deep search
npx ts-node run-multilevel-rag.ts --phases 3
```

### Live Monitoring
```bash
# Terminal monitor (in separate terminal)
npx ts-node parallel-monitor.ts

# Web dashboard
# Open rag-monitor-dashboard.html in browser
```

### Search Pattern
- **Phase 1**: 10 agents × initial search = ~35 results
- **Phase 2**: 10 agents × 10 top results = 100 searches → ~200 results
- **Phase 3+**: Recursive deep-dive continues with top 10 from previous phase

## 🎯 System Overview

The Research Swarm consists of:

### Core Components
- **API Gateway**: REST API interface for submitting queries
- **Query Classifier**: Analyzes and classifies incoming queries
- **Orchestrator**: Coordinates agent activities
- **Voting System**: Determines consensus among agent results
- **Synthesis Engine**: Combines results into coherent output

### Active Agents (2 of 10 implemented)
- ✅ **Academic Agent**: Searches scholarly papers and research
- ✅ **Open Source Agent**: Searches GitHub, Stack Overflow, and packages
- 🚧 Patent Agent (coming soon)
- 🚧 International Agent (coming soon)
- 🚧 Conference Agent (coming soon)
- 🚧 Educational Agent (coming soon)
- 🚧 Standards Agent (coming soon)
- 🚧 Community Agent (coming soon)
- 🚧 Dataset Agent (coming soon)
- 🚧 Meta-Analysis Agent (coming soon)

## 📡 API Usage

### Submit a Research Query

```bash
POST http://localhost:3000/research/query
Content-Type: application/json
Authorization: Bearer <token>

{
  "query": "What are the latest advances in quantum computing?",
  "priority": 1
}
```

### Get Query Results

```bash
GET http://localhost:3000/research/query/{queryId}
Authorization: Bearer <token>
```

### Authentication

First, register or login:

```bash
POST http://localhost:3000/auth/register
Content-Type: application/json

{
  "username": "researcher",
  "password": "secure_password",
  "email": "researcher@example.com"
}
```

## 🎨 Architecture

```
┌─────────────────┐
│   API Gateway   │
└────────┬────────┘
         │
┌────────▼────────┐
│Query Classifier │
└────────┬────────┘
         │
┌────────▼────────┐
│  Orchestrator   │
└────────┬────────┘
         │
    ┌────┴────┬──────┬──────┐
    │         │      │      │
┌───▼──┐ ┌───▼──┐ ┌─▼──┐ ┌─▼──┐
│Agent1│ │Agent2│ │... │ │AgentN│
└───┬──┘ └───┬──┘ └─┬──┘ └─┬──┘
    │         │      │      │
    └────┬────┴──────┴──────┘
         │
┌────────▼────────┐
│  Voting System  │
└────────┬────────┘
         │
┌────────▼────────┐
│Synthesis Engine │
└────────┬────────┘
         │
    Final Result
```

## 🛠 Development

### Project Structure
```
bmadsearch1/
├── packages/           # Core packages
│   ├── core/          # Shared utilities and interfaces
│   ├── api-gateway/   # REST API
│   ├── query-classifier/
│   ├── orchestrator/
│   ├── voting/
│   ├── synthesis/
│   └── agents/        # Agent implementations
│       ├── academic/
│       ├── open-source/
│       └── ...
├── apps/              # Application entry points
│   └── main/
├── infrastructure/    # Docker and deployment
└── docs/             # Documentation and stories
```

### Available Scripts

```bash
# Install dependencies
npm install

# Build all packages
npm run build

# Start development server
npm run dev

# Run tests
npm test

# Lint code
npm run lint

# Format code
npm run format
```

### Docker Services

- **Redis** (port 6379): Caching and queue management
- **PostgreSQL** (port 5432): Database
- **LocalStack** (port 4566): AWS services simulation
- **ElasticMQ** (port 9324): SQS simulation
- **DynamoDB Local** (port 8000): DynamoDB simulation

## 📊 Monitoring

- **API Documentation**: http://localhost:3000/api
- **Queue Dashboard**: http://localhost:3000/admin/queues
- **Health Check**: http://localhost:3000/health
- **Metrics**: http://localhost:3000/metrics

## 🔧 Configuration

Edit `.env` file for configuration:

```env
# Node Environment
NODE_ENV=development
PORT=3000

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Database
DATABASE_URL=postgresql://swarm_user:swarm_password@localhost:5432/research_swarm

# API Keys (add your own)
GITHUB_TOKEN=your-github-token
OPENAI_API_KEY=your-openai-key
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:cov

# Run specific package tests
npm test --workspace=@research-swarm/core
```

## 🐛 Troubleshooting

### Docker Issues
```bash
# Reset Docker services
docker-compose down -v
docker-compose up -d
```

### Port Conflicts
If ports are already in use, modify `docker-compose.yml` to use different ports.

### Build Issues
```bash
# Clean and rebuild
npm run clean
npm install
npm run build
```

## 📝 License

MIT

## 🤝 Contributing

Contributions are welcome! Please read the contributing guidelines before submitting PRs.

## 🎯 Roadmap

- [x] Core infrastructure
- [x] Academic Agent
- [x] Open Source Agent
- [x] Basic Voting System
- [x] Basic Synthesis
- [ ] Remaining 8 Agents
- [ ] Advanced ML Intelligence Layer
- [ ] Web UI Dashboard
- [ ] API Rate Limiting
- [ ] Production Deployment

## 💡 Support

For issues and questions, please check the documentation or create an issue in the repository.

---

Built with ❤️ using NestJS, TypeScript, and Docker