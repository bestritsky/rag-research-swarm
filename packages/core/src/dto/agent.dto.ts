import { AgentStatus, AgentType, AgentCapabilities, AgentMetrics } from '../interfaces/agent.interface';

export class AgentStatusDto {
  id: string;
  type: AgentType;
  name: string;
  status: AgentStatus;
  metrics: AgentMetrics;
}

export class AgentHealthDto {
  agentId: string;
  healthy: boolean;
  lastCheck: Date;
  issues?: string[];
}

export class AgentAssignmentDto {
  queryId: string;
  agents: Array<{
    id: string;
    type: AgentType;
    priority: number;
  }>;
  strategy: string;
}