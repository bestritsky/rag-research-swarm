import { Injectable } from '@nestjs/common';
import {
  BaseService,
  IVotingService,
  ResearchResult,
  Vote,
  VotingResult,
  VotingCriteria,
  VotingStrategy,
  CacheService,
  MetricsService,
  REDIS_KEYS,
  MetricsUtils,
} from '@research-swarm/core';
import { ConfidenceVotingStrategy } from './strategies/confidence-voting.strategy';
import { WeightedVotingStrategy } from './strategies/weighted-voting.strategy';

@Injectable()
export class VotingService extends BaseService implements IVotingService {
  private strategies: Map<VotingStrategy, any>;

  constructor(
    private readonly cacheService: CacheService,
    private readonly metricsService: MetricsService,
    private readonly confidenceStrategy: ConfidenceVotingStrategy,
    private readonly weightedStrategy: WeightedVotingStrategy,
  ) {
    super('VotingService');
    
    this.strategies = new Map([
      [VotingStrategy.CONFIDENCE_BASED, this.confidenceStrategy],
      [VotingStrategy.WEIGHTED_AVERAGE, this.weightedStrategy],
    ]);
  }

  async castVote(
    result: ResearchResult,
    criteria: VotingCriteria,
  ): Promise<Vote> {
    const startTime = Date.now();
    
    try {
      // Calculate vote score based on result quality
      const score = this.calculateVoteScore(result);
      
      // Create vote
      const vote: Vote = {
        agentId: result.agentId,
        resultId: `${result.queryId}-${result.agentId}`,
        score,
        confidence: result.confidence,
        rationale: this.generateRationale(result, score),
        timestamp: new Date(),
      };

      // Cache the vote
      await this.cacheService.setHash(
        `${REDIS_KEYS.RESULTS}:votes:${result.queryId}`,
        vote.resultId,
        JSON.stringify(vote),
      );

      const duration = Date.now() - startTime;
      await this.metricsService.timing('voting.cast_time', duration);
      
      this.logInfo(`Vote cast for result ${vote.resultId} with score ${score}`);
      
      return vote;
    } catch (error) {
      this.logError(`Failed to cast vote for result`, error.stack);
      throw error;
    }
  }

  async collectVotes(queryId: string, timeout: number): Promise<Vote[]> {
    const startTime = Date.now();
    const votes: Vote[] = [];
    
    // Poll for votes until timeout
    while (Date.now() - startTime < timeout) {
      const voteData = await this.cacheService.getAllHash(
        `${REDIS_KEYS.RESULTS}:votes:${queryId}`,
      );

      for (const voteStr of Object.values(voteData)) {
        try {
          const vote = JSON.parse(voteStr);
          vote.timestamp = new Date(vote.timestamp);
          votes.push(vote);
        } catch (error) {
          this.logWarn(`Failed to parse vote: ${error.message}`);
        }
      }

      if (votes.length >= 2) {
        // We have enough votes, can proceed
        break;
      }

      await this.delay(500);
    }

    this.logInfo(`Collected ${votes.length} votes for query ${queryId}`);
    
    return votes;
  }

  async determineConsensus(
    votes: Vote[],
    strategy: VotingStrategy,
  ): Promise<VotingResult> {
    const startTime = Date.now();
    
    if (votes.length === 0) {
      throw new Error('No votes to determine consensus');
    }

    const queryId = votes[0].resultId.split('-')[0];
    
    try {
      // Get the appropriate strategy
      const votingStrategy = this.strategies.get(strategy);
      
      if (!votingStrategy) {
        throw new Error(`Unknown voting strategy: ${strategy}`);
      }

      // Apply strategy to determine winners
      const winningResults = await votingStrategy.determineWinners(votes);
      
      // Calculate consensus metrics
      const consensus = this.calculateConsensusLevel(votes);
      const avgConfidence = MetricsUtils.calculateAverage(votes.map(v => v.confidence));
      const disagreement = this.calculateDisagreementLevel(votes);

      const result: VotingResult = {
        queryId,
        winningResults,
        votes,
        consensus,
        strategy,
        metadata: {
          totalVotes: votes.length,
          averageConfidence: avgConfidence,
          processingTime: Date.now() - startTime,
          disagreementLevel: disagreement,
        },
      };

      // Cache the result
      await this.cacheService.set(
        `${REDIS_KEYS.RESULTS}:voting:${queryId}`,
        result,
        86400,
      );

      await this.metricsService.timing('voting.consensus_time', result.metadata.processingTime);
      await this.metricsService.gauge('voting.consensus_level', consensus);
      
      this.logInfo(
        `Consensus determined for query ${queryId}: ${consensus} with ${winningResults.length} winners`,
      );

      return result;
    } catch (error) {
      this.logError(`Failed to determine consensus for query ${queryId}`, error.stack);
      throw error;
    }
  }

  async getVotingHistory(queryId: string): Promise<VotingResult[]> {
    const history: VotingResult[] = [];
    
    // Retrieve from cache
    const cached = await this.cacheService.get<VotingResult>(
      `${REDIS_KEYS.RESULTS}:voting:${queryId}`,
    );
    
    if (cached) {
      history.push(cached);
    }

    return history;
  }

  private calculateVoteScore(result: ResearchResult): number {
    let score = 0;

    // Base score from confidence
    score += result.confidence * 0.4;

    // Score from number of sources
    const sourceScore = Math.min(result.sources.length / 20, 1.0);
    score += sourceScore * 0.3;

    // Score from source quality
    const avgSourceQuality = result.sources.length > 0
      ? result.sources.reduce((sum, s) => sum + (s.relevance * s.credibility), 0) / result.sources.length
      : 0;
    score += avgSourceQuality * 0.2;

    // Score from processing efficiency
    const efficiencyScore = result.processingTime < 5000 ? 1.0 :
                           result.processingTime < 10000 ? 0.8 :
                           result.processingTime < 20000 ? 0.6 : 0.4;
    score += efficiencyScore * 0.1;

    return Math.min(score, 1.0);
  }

  private generateRationale(result: ResearchResult, score: number): string {
    const factors: string[] = [];

    if (result.confidence > 0.8) {
      factors.push('high confidence');
    }
    
    if (result.sources.length > 10) {
      factors.push(`${result.sources.length} sources`);
    }
    
    if (result.processingTime < 5000) {
      factors.push('fast processing');
    }

    if (result.findings.keyPoints.length > 5) {
      factors.push('comprehensive findings');
    }

    return `Score ${score.toFixed(2)} based on: ${factors.join(', ')}`;
  }

  private calculateConsensusLevel(votes: Vote[]): number {
    if (votes.length < 2) return 1.0;

    const scores = votes.map(v => v.score);
    const stdDev = MetricsUtils.calculateStandardDeviation(scores);
    
    // Lower standard deviation means higher consensus
    // Normalize to 0-1 range where 1 is perfect consensus
    const maxStdDev = 0.5; // Maximum expected standard deviation
    const consensus = Math.max(0, 1 - (stdDev / maxStdDev));
    
    return consensus;
  }

  private calculateDisagreementLevel(votes: Vote[]): number {
    if (votes.length < 2) return 0;

    const scores = votes.map(v => v.score);
    const min = Math.min(...scores);
    const max = Math.max(...scores);
    
    return max - min; // Range of scores indicates disagreement
  }
}