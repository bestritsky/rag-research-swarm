# Core Workflows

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
