# Data Models

## Query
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

## AgentTask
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

## AgentResult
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

## VotingResult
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
