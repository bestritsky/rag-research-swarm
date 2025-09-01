import { ResearchQuery, ResearchResult } from './research.interface';

export enum AgentType {
  ACADEMIC = 'academic',
  OPEN_SOURCE = 'open_source',
  PATENT = 'patent',
  INTERNATIONAL = 'international',
  CONFERENCE = 'conference',
  EDUCATIONAL = 'educational',
  STANDARDS = 'standards',
  COMMUNITY = 'community',
  DATASET = 'dataset',
  META_ANALYSIS = 'meta_analysis',
}

export enum AgentStatus {
  IDLE = 'idle',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  ERROR = 'error',
  TIMEOUT = 'timeout',
}

export interface AgentCapabilities {
  maxConcurrentQueries: number;
  specializations: string[];
  supportedLanguages: string[];
  dataSourceAccess: string[];
  processingTimeMs: number;
  reliability: number;
}

export interface AgentMetrics {
  totalQueries: number;
  successfulQueries: number;
  failedQueries: number;
  averageProcessingTime: number;
  lastQueryTime: Date;
  uptime: number;
  accuracy: number;
}

export interface IAgent {
  id: string;
  type: AgentType;
  name: string;
  status: AgentStatus;
  capabilities: AgentCapabilities;
  metrics: AgentMetrics;
  
  processQuery(query: ResearchQuery): Promise<ResearchResult>;
  getStatus(): AgentStatus;
  getMetrics(): AgentMetrics;
  reset(): void;
  healthCheck(): Promise<boolean>;
}