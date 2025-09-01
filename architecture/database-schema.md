# Database Schema

## DynamoDB Tables

### Queries Table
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

### AgentTasks Table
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

### Results Table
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

## Redis Cache Schema
```
Cache Key Pattern: query:{embedding_hash}
TTL: 3600 seconds (1 hour)
Value: JSON stringified result
```

## Pinecone Vector Index
```
Index Name: query-embeddings
Dimensions: 1536 (OpenAI ada-002)
Metric: Cosine similarity
Metadata: queryId, timestamp, userId
```
