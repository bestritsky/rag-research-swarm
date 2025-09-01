import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import {
  QUEUE_NAMES,
  ResearchQuery,
  QueueService,
  CacheService,
  MetricsService,
  LoggerService,
  REDIS_KEYS,
} from '@research-swarm/core';
import { ClassifierService } from '../services/classifier.service';

@Processor(QUEUE_NAMES.QUERY_PROCESSING)
export class QueryProcessor {
  constructor(
    private readonly classifierService: ClassifierService,
    private readonly queueService: QueueService,
    private readonly cacheService: CacheService,
    private readonly metricsService: MetricsService,
    private readonly loggerService: LoggerService,
  ) {}

  @Process()
  async handleQuery(job: Job<ResearchQuery>) {
    const query = job.data;
    this.loggerService.log(`Processing query ${query.id} in classifier`);

    try {
      const startTime = Date.now();
      
      const classification = await this.classifierService.classifyQuery(query);
      
      query.complexity = classification.complexity;
      query.domains = classification.domains;
      query.keywords = classification.keywords;
      query.language = classification.language;

      await this.cacheService.set(
        `${REDIS_KEYS.QUERY_CACHE}:${query.id}:classified`,
        classification,
        86400,
      );

      const agentJobs = classification.recommendedAgents.map((agentType, index) => ({
        name: `agent-${agentType}`,
        data: {
          queryId: query.id,
          query: query.query,
          agentType,
          complexity: classification.complexity,
          domains: classification.domains,
          keywords: classification.keywords,
          priority: index,
        },
        opts: {
          priority: query.priority || 1,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      }));

      for (const agentJob of agentJobs) {
        await this.queueService.addJob(
          QUEUE_NAMES.AGENT_TASKS,
          agentJob.data,
          agentJob.opts,
        );
      }

      const processingTime = Date.now() - startTime;
      await this.metricsService.timing('query.classification_time', processingTime);
      await this.metricsService.increment('query.classified');

      this.loggerService.log(
        `Query ${query.id} classified and dispatched to ${agentJobs.length} agents in ${processingTime}ms`,
      );

      return {
        queryId: query.id,
        classification,
        agentsDispatched: agentJobs.length,
        processingTime,
      };
    } catch (error) {
      this.loggerService.error(`Failed to process query ${query.id}`, error.stack);
      await this.metricsService.increment('query.classification_failed');
      
      throw error;
    }
  }
}