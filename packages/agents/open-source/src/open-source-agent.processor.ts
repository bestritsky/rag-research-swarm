import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import {
  QUEUE_NAMES,
  ResearchQuery,
  ResearchResult,
  LoggerService,
  MetricsService,
  AgentType,
  QueryComplexity,
  QueryDomain,
} from '@research-swarm/core';
import { OpenSourceAgentService } from './open-source-agent.service';

@Processor(QUEUE_NAMES.AGENT_TASKS)
export class OpenSourceAgentProcessor {
  constructor(
    private readonly openSourceAgent: OpenSourceAgentService,
    private readonly loggerService: LoggerService,
    private readonly metricsService: MetricsService,
  ) {}

  @Process({ name: `agent-${AgentType.OPEN_SOURCE}` })
  async processOpenSourceQuery(job: Job<{
    queryId: string;
    query: string;
    agentType: AgentType;
    complexity?: QueryComplexity;
    domains?: QueryDomain[];
    keywords?: string[];
    language?: string;
  }>): Promise<ResearchResult> {
    const data = job.data;
    
    // Only process if this is for the open source agent
    if (data.agentType !== AgentType.OPEN_SOURCE) {
      return null as any;
    }

    this.loggerService.log(`Open Source agent processing query ${data.queryId}`);
    const startTime = Date.now();

    try {
      const researchQuery: ResearchQuery = {
        id: data.queryId,
        query: data.query,
        complexity: data.complexity || QueryComplexity.MODERATE,
        domains: data.domains || [],
        timestamp: new Date(),
        keywords: data.keywords,
        language: data.language,
        embeddings: [],
      };

      const result = await this.openSourceAgent.processQuery(researchQuery);

      const duration = Date.now() - startTime;
      await this.metricsService.timing('open_source_agent.processing_time', duration);
      await this.metricsService.increment('open_source_agent.queries_processed');
      
      this.loggerService.log(
        `Open Source agent completed query ${data.queryId} in ${duration}ms with ${result.sources.length} sources`,
      );

      return result;
    } catch (error) {
      this.loggerService.error(
        `Open Source agent failed for query ${data.queryId}`,
        error.stack,
      );
      await this.metricsService.increment('open_source_agent.failures');
      throw error;
    }
  }
}