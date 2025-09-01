# Components

## Query Classifier/Router
**Responsibility:** Analyze incoming queries, generate embeddings, route to appropriate agents

**Key Interfaces:**
- POST /classify - Accept query, return routing decision
- GET /agents/capabilities - List agent capabilities

**Dependencies:** Vector DB, Semantic Cache

**Technology Stack:** NestJS service, OpenAI embeddings, Pinecone vector search

## Task Orchestrator
**Responsibility:** Manage parallel agent execution, handle retries, track progress

**Key Interfaces:**
- Message consumer from SQS
- Progress webhooks for monitoring

**Dependencies:** Message Queue, All Expert Agents

**Technology Stack:** NestJS service, AWS SQS, Bull queue management

## Expert Agent Base
**Responsibility:** Common functionality for all agents (retry, rate limiting, metrics)

**Key Interfaces:**
- Abstract execute() method
- Metrics emission interface

**Dependencies:** External APIs (varies by agent)

**Technology Stack:** NestJS base class, Axios for HTTP, Circuit breaker library

## Academic Research Agent
**Responsibility:** Search and analyze academic papers from ArXiv, Scholar

**Key Interfaces:**
- ArXiv API integration
- Scholar scraping interface

**Dependencies:** ArXiv API, Google Scholar

**Technology Stack:** Puppeteer for scraping, PDF parsing libraries

## Voting & Ranking Engine
**Responsibility:** Aggregate results, apply voting algorithms, rank findings

**Key Interfaces:**
- POST /vote - Submit results for voting
- GET /rankings - Retrieve ranked results

**Dependencies:** All Agent Results

**Technology Stack:** NestJS service, custom voting algorithms

## Result Synthesis Service
**Responsibility:** Deduplicate, resolve conflicts, generate summaries

**Key Interfaces:**
- POST /synthesize - Process voting results
- GET /summary - Retrieve hierarchical summary

**Dependencies:** Voting Engine, QA Module

**Technology Stack:** NestJS service, LangChain for summarization
