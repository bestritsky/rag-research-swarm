import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import {
  QUEUE_NAMES,
  ResearchResult,
  VotingResult,
  SynthesisStrategy,
  SynthesisConfig,
  LoggerService,
  MetricsService,
} from '@research-swarm/core';
import { SynthesisService } from './synthesis.service';

@Processor(QUEUE_NAMES.SYNTHESIS)
export class SynthesisProcessor {
  constructor(
    private readonly synthesisService: SynthesisService,
    private readonly loggerService: LoggerService,
    private readonly metricsService: MetricsService,
  ) {}

  @Process()
  async handleSynthesis(job: Job<{
    queryId: string;
    results: ResearchResult[];
    votingResult: VotingResult;
    strategy: SynthesisStrategy;
    config: SynthesisConfig;
  }>) {
    const { queryId, results, votingResult, config } = job.data;
    
    this.loggerService.log(
      `Processing synthesis for query ${queryId} with ${results.length} results using ${config.strategy} strategy`,
    );
    const startTime = Date.now();

    try {
      // Perform synthesis
      const synthesizedResult = await this.synthesisService.synthesize(
        results,
        votingResult,
        config,
      );

      // Generate narrative if requested
      if (config.strategy === SynthesisStrategy.NARRATIVE) {
        const narrative = await this.synthesisService.generateNarrative(synthesizedResult);
        synthesizedResult.summary = narrative;
      }

      const duration = Date.now() - startTime;
      await this.metricsService.timing('synthesis.total_time', duration);
      await this.metricsService.increment('synthesis.completed');
      
      this.loggerService.log(
        `Synthesis completed for query ${queryId} in ${duration}ms. ` +
        `Confidence: ${(synthesizedResult.confidence * 100).toFixed(1)}%`,
      );

      return synthesizedResult;
    } catch (error) {
      this.loggerService.error(`Synthesis failed for query ${queryId}`, error.stack);
      await this.metricsService.increment('synthesis.failures');
      throw error;
    }
  }
}