import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import {
  QUEUE_NAMES,
  ResearchResult,
  VotingCriteria,
  VotingStrategy,
  LoggerService,
  MetricsService,
} from '@research-swarm/core';
import { VotingService } from './voting.service';

@Processor(QUEUE_NAMES.VOTING)
export class VotingProcessor {
  constructor(
    private readonly votingService: VotingService,
    private readonly loggerService: LoggerService,
    private readonly metricsService: MetricsService,
  ) {}

  @Process()
  async handleVoting(job: Job<{
    queryId: string;
    results: ResearchResult[];
    strategy: VotingStrategy;
    criteria: VotingCriteria;
  }>) {
    const { queryId, results, strategy, criteria } = job.data;
    
    this.loggerService.log(`Processing voting for query ${queryId} with ${results.length} results`);
    const startTime = Date.now();

    try {
      // Cast votes for each result
      const votePromises = results.map(result =>
        this.votingService.castVote(result, criteria)
      );
      
      const votes = await Promise.all(votePromises);
      
      // Determine consensus
      const votingResult = await this.votingService.determineConsensus(votes, strategy);
      
      const duration = Date.now() - startTime;
      await this.metricsService.timing('voting.total_time', duration);
      await this.metricsService.increment('voting.completed');
      
      this.loggerService.log(
        `Voting completed for query ${queryId} in ${duration}ms. ` +
        `Consensus: ${votingResult.consensus}, Winners: ${votingResult.winningResults.length}`,
      );

      return votingResult;
    } catch (error) {
      this.loggerService.error(`Voting failed for query ${queryId}`, error.stack);
      await this.metricsService.increment('voting.failures');
      throw error;
    }
  }
}