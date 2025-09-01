# How to Test Research Swarm Search Functionality

## 🚀 Quick Start

The Research Swarm has a sophisticated multi-agent search system. Here's how to test it:

## 1. Prerequisites

Make sure you have:
- Redis running: `docker-compose up -d redis`
- The API running: `npm run start:dev` or `npx ts-node ts-node-100-percent.ts`

## 2. Testing Methods

### Method 1: Using the Test Scripts (Recommended)

```bash
# Run the comprehensive TypeScript test
npx ts-node test-research-swarm.ts

# Or use the simple shell script
./test-search-simple.sh
```

### Method 2: Using curl Commands

```bash
# 1. Health Check
curl http://localhost:3000/api/health

# 2. Submit a Research Query
curl -X POST http://localhost:3000/api/research/query \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What are the latest advancements in quantum computing?",
    "options": {
      "depth": "comprehensive",
      "sources": ["academic", "technical", "news"],
      "maxResults": 20
    }
  }'

# 3. Get Query Results (replace QUERY_ID with actual ID)
curl http://localhost:3000/api/research/query/QUERY_ID

# 4. Get Query History
curl http://localhost:3000/api/research/queries?limit=5
```

### Method 3: Using Postman

1. Import the API:
   - Open Postman
   - Click "Import" → "Link"
   - Enter: `http://localhost:3000/api-json`

2. Test endpoints:
   - `GET /api/health` - Check if API is running
   - `POST /api/research/query` - Submit research queries
   - `GET /api/research/query/{id}` - Get results

### Method 4: Using Swagger UI

1. Open browser: http://localhost:3000/api
2. Browse available endpoints
3. Use "Try it out" to test directly

### Method 5: Using Playwright Browser Automation

```bash
# The test script already includes Playwright tests
npx ts-node test-research-swarm.ts
```

## 3. Example Research Queries

### Technical Research
```json
{
  "query": "Compare React vs Vue vs Angular for enterprise applications",
  "options": {
    "depth": "detailed",
    "sources": ["technical", "community"],
    "maxResults": 15
  }
}
```

### Academic Research
```json
{
  "query": "Latest breakthroughs in machine learning optimization",
  "options": {
    "depth": "comprehensive",
    "sources": ["academic", "research"],
    "maxResults": 20,
    "timeRange": "3months"
  }
}
```

### Market Research
```json
{
  "query": "Cloud computing market trends 2024",
  "options": {
    "depth": "standard",
    "sources": ["news", "business"],
    "maxResults": 10
  }
}
```

## 4. Understanding the Search Flow

1. **Query Submission** → API receives your research question
2. **Agent Orchestration** → 10 specialized agents are assigned
3. **Parallel Search** → Agents search different sources simultaneously
4. **Result Aggregation** → Results are collected and ranked
5. **Consensus Building** → Agents vote on best results
6. **Final Summary** → Comprehensive answer is generated

## 5. Testing Different Components

### Test Agent System
```bash
# Check if agents are processing
curl http://localhost:3000/api/agents/status
```

### Test Queue System
```bash
# Check Bull queue status
curl http://localhost:3000/api/queues/status
```

### Test Redis Connection
```bash
# Verify Redis is working
redis-cli ping
```

## 6. Authentication (If Required)

Some endpoints may require authentication:

```bash
# 1. Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePass123!",
    "name": "Test User"
  }'

# 2. Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePass123!"
  }'

# 3. Use the token in subsequent requests
curl http://localhost:3000/api/research/query \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{"query": "Your research question"}'
```

## 7. Monitoring Search Progress

The Research Swarm provides real-time updates:

```javascript
// Using WebSockets (if implemented)
const ws = new WebSocket('ws://localhost:3000/research/updates');
ws.on('message', (data) => {
  console.log('Search Update:', JSON.parse(data));
});
```

## 8. Expected Results Structure

```json
{
  "id": "query-123456",
  "status": "completed",
  "query": "Your research question",
  "results": [
    {
      "title": "Result Title",
      "source": "Academic Paper",
      "relevance": 0.95,
      "summary": "Key findings...",
      "url": "https://...",
      "metadata": {
        "author": "...",
        "date": "2024-01-15",
        "citations": 42
      }
    }
  ],
  "summary": "Comprehensive answer synthesized from all sources...",
  "consensus": {
    "agreement": 0.87,
    "confidence": 0.92
  },
  "processingTime": 12500,
  "agentsUsed": 10,
  "sourcesSearched": 45
}
```

## 9. Troubleshooting

### API Not Responding
```bash
# Check if server is running
ps aux | grep node

# Check logs
npm run start:dev
```

### No Results Returned
```bash
# Check Redis
redis-cli
> KEYS *

# Check Bull queues
curl http://localhost:3000/admin/queues
```

### Authentication Issues
```bash
# Test without auth first
curl http://localhost:3000/api/health

# Then test protected endpoints
```

## 10. Performance Testing

```bash
# Send multiple queries in parallel
for i in {1..10}; do
  curl -X POST http://localhost:3000/api/research/query \
    -H "Content-Type: application/json" \
    -d "{\"query\": \"Test query $i\"}" &
done
```

## Quick Test Right Now

Since the simple ts-node server is running, you can test it immediately:

```bash
# Test the running server
curl http://localhost:3000/
curl http://localhost:3000/health
curl http://localhost:3000/research

# Or use Playwright to test in browser
npx ts-node test-with-playwright.ts
```

The Research Swarm's search functionality is designed to:
- Process complex research queries
- Use 10 parallel agents for comprehensive search
- Aggregate and rank results by relevance
- Build consensus among agents
- Provide detailed, sourced answers

Test it now with your own research questions!