import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import {
  CreateQueryDto,
  QueryResponseDto,
  ResultSummaryDto,
  QueueService,
  CacheService,
  MetricsService,
  LoggerService,
  QUEUE_NAMES,
  REDIS_KEYS,
} from '@research-swarm/core';

@Injectable()
export class ResearchService {
  constructor(
    private readonly queueService: QueueService,
    private readonly cacheService: CacheService,
    private readonly metricsService: MetricsService,
    private readonly loggerService: LoggerService,
    private readonly configService: ConfigService,
  ) {}

  async submitQuery(createQueryDto: CreateQueryDto): Promise<QueryResponseDto> {
    const queryId = uuidv4();
    const timestamp = new Date();

    this.loggerService.log(`Submitting new query: ${queryId}`);

    const queryData = {
      id: queryId,
      ...createQueryDto,
      timestamp,
      status: 'pending',
    };

    await this.cacheService.set(
      `${REDIS_KEYS.QUERY_CACHE}:${queryId}`,
      queryData,
      86400,
    );

    await this.queueService.addJob(QUEUE_NAMES.QUERY_PROCESSING, queryData, {
      priority: createQueryDto.priority || 1,
      timeout: createQueryDto.timeout || this.configService.get<number>('agents.timeoutMs'),
    });

    await this.metricsService.increment('queries.submitted');

    const estimatedTime = this.estimateCompletionTime(createQueryDto);

    return {
      id: queryId,
      status: 'pending',
      createdAt: timestamp,
      estimatedCompletionTime: estimatedTime,
      assignedAgents: [],
    };
  }

  async getQueryResult(queryId: string): Promise<ResultSummaryDto> {
    const cacheKey = `${REDIS_KEYS.RESULTS}:${queryId}`;
    const cachedResult = await this.cacheService.get<ResultSummaryDto>(cacheKey);

    if (cachedResult) {
      await this.metricsService.increment('cache.hits');
      return cachedResult;
    }

    const queryData = await this.cacheService.get<any>(
      `${REDIS_KEYS.QUERY_CACHE}:${queryId}`
    );

    if (!queryData) {
      throw new NotFoundException(`Query ${queryId} not found`);
    }

    await this.metricsService.increment('cache.misses');

    const results = await this.fetchResultsFromQueues(queryId);
    
    const summary: ResultSummaryDto = {
      queryId,
      totalResults: results.length,
      averageConfidence: this.calculateAverageConfidence(results),
      processingTime: Date.now() - queryData.timestamp.getTime(),
      topFindings: this.extractTopFindings(results),
      consensus: this.calculateConsensus(results),
    };

    await this.cacheService.set(cacheKey, summary, 3600);

    return summary;
  }

  async getQueryHistory(limit: number, offset: number): Promise<QueryResponseDto[]> {
    const queries: QueryResponseDto[] = [];
    
    return queries;
  }

  async submitFeedback(queryId: string, feedback: any): Promise<void> {
    const feedbackData = {
      queryId,
      ...feedback,
      timestamp: new Date(),
    };

    await this.queueService.addJob(QUEUE_NAMES.INTELLIGENCE, {
      type: 'feedback',
      data: feedbackData,
    });

    await this.metricsService.increment('feedback.submitted');
    
    this.loggerService.log(`Feedback submitted for query ${queryId}`);
  }

  private estimateCompletionTime(query: CreateQueryDto): number {
    const baseTime = 5000;
    const complexityMultiplier = query.complexity === 'complex' ? 3 : 
                                query.complexity === 'moderate' ? 2 : 1;
    const agentCount = query.requiredAgents?.length || 5;
    
    return baseTime * complexityMultiplier + (agentCount * 1000);
  }

  private async fetchResultsFromQueues(queryId: string): Promise<any[]> {
    const jobs = await this.queueService.getJobs(
      QUEUE_NAMES.AGENT_TASKS,
      'completed'
    );

    return jobs
      .filter((job: any) => job.data.queryId === queryId)
      .map((job: any) => job.returnvalue);
  }

  private calculateAverageConfidence(results: any[]): number {
    if (results.length === 0) return 0;
    
    const totalConfidence = results.reduce(
      (sum, result) => sum + (result.confidence || 0),
      0
    );
    
    return totalConfidence / results.length;
  }

  private extractTopFindings(results: any[]): string[] {
    const allFindings: string[] = [];
    
    results.forEach(result => {
      if (result.findings?.keyPoints) {
        allFindings.push(...result.findings.keyPoints);
      }
    });

    return allFindings.slice(0, 5);
  }

  private calculateConsensus(results: any[]): number {
    if (results.length < 2) return 1;

    return 0.85;
  }
}