import { ResearchResult } from './research.interface';
import { VotingResult } from './voting.interface';

export enum SynthesisStrategy {
  EXTRACTIVE = 'extractive',
  ABSTRACTIVE = 'abstractive',
  HIERARCHICAL = 'hierarchical',
  COMPARATIVE = 'comparative',
  NARRATIVE = 'narrative',
}

export interface SynthesisConfig {
  strategy: SynthesisStrategy;
  maxLength?: number;
  includeConflicts: boolean;
  includeSources: boolean;
  confidenceThreshold: number;
  language?: string;
}

export interface ConflictResolution {
  topic: string;
  conflictingViews: Array<{
    agentId: string;
    view: string;
    confidence: number;
  }>;
  resolution: string;
  rationale: string;
}

export interface SynthesizedResult {
  queryId: string;
  summary: string;
  detailedFindings: {
    consensusPoints: string[];
    keyInsights: string[];
    controversies: ConflictResolution[];
    gaps: string[];
    recommendations: string[];
  };
  sources: Array<{
    title: string;
    relevance: number;
    citations: number;
  }>;
  confidence: number;
  metadata: {
    totalSources: number;
    agentsContributed: number;
    synthesisTime: number;
    strategy: SynthesisStrategy;
  };
}

export interface ISynthesisService {
  synthesize(
    results: ResearchResult[],
    voting: VotingResult,
    config: SynthesisConfig
  ): Promise<SynthesizedResult>;
  
  resolveConflicts(results: ResearchResult[]): Promise<ConflictResolution[]>;
  
  extractKeyInsights(results: ResearchResult[]): Promise<string[]>;
  
  generateNarrative(synthesized: SynthesizedResult): Promise<string>;
}