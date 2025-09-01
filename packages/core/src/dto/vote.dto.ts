import { VotingStrategy } from '../interfaces/voting.interface';

export class CastVoteDto {
  resultId: string;
  score: number;
  confidence: number;
  rationale?: string;
}

export class VotingResultDto {
  queryId: string;
  winningResults: string[];
  consensus: number;
  strategy: VotingStrategy;
  totalVotes: number;
  averageConfidence: number;
}