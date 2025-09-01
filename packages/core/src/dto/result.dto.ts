import { ResearchFindings, ResearchSource } from '../interfaces/research.interface';

export class ResearchResultDto {
  queryId: string;
  agentId: string;
  agentType: string;
  findings: ResearchFindings;
  sources: ResearchSource[];
  processingTime: number;
  timestamp: Date;
  confidence: number;
  metadata?: Record<string, any>;
}

export class ResultSummaryDto {
  queryId: string;
  totalResults: number;
  averageConfidence: number;
  processingTime: number;
  topFindings: string[];
  consensus: number;
}