import { ResearchResult } from './research.interface';

export enum VotingStrategy {
  WEIGHTED_AVERAGE = 'weighted_average',
  MAJORITY_CONSENSUS = 'majority_consensus',
  EXPERTISE_WEIGHTED = 'expertise_weighted',
  CONFIDENCE_BASED = 'confidence_based',
  HYBRID = 'hybrid',
}

export interface VoteWeight {
  agentId: string;
  weight: number;
  rationale: string;
}

export interface VotingCriteria {
  minimumVotes: number;
  minimumConfidence: number;
  timeoutMs: number;
  strategy: VotingStrategy;
  weights?: VoteWeight[];
}

export interface Vote {
  agentId: string;
  resultId: string;
  score: number;
  confidence: number;
  rationale?: string;
  timestamp: Date;
}

export interface VotingResult {
  queryId: string;
  winningResults: string[];
  votes: Vote[];
  consensus: number;
  strategy: VotingStrategy;
  metadata: {
    totalVotes: number;
    averageConfidence: number;
    processingTime: number;
    disagreementLevel: number;
  };
}

export interface IVotingService {
  castVote(result: ResearchResult, criteria: VotingCriteria): Promise<Vote>;
  collectVotes(queryId: string, timeout: number): Promise<Vote[]>;
  determineConsensus(votes: Vote[], strategy: VotingStrategy): Promise<VotingResult>;
  getVotingHistory(queryId: string): Promise<VotingResult[]>;
}