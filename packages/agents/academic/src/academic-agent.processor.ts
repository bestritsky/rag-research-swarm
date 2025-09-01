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
import { AcademicAgentService } from './academic-agent.service';

@Processor(QUEUE_NAMES.AGENT_TASKS)
export class AcademicAgentProcessor {
  constructor(
    private readonly academicAgent: AcademicAgentService,
    private readonly loggerService: LoggerService,
    private readonly metricsService: MetricsService,
  ) {}

  @Process({ name: `agent-${AgentType.ACADEMIC}` })
  async processAcademicQuery(job: Job<{
    queryId: string;
    query: string;
    agentType: AgentType;
    complexity?: QueryComplexity;
    domains?: QueryDomain[];
    keywords?: string[];
    language?: string;
  }>): Promise<ResearchResult> {
    const data = job.data;
    
    // Only process if this is for the academic agent
    if (data.agentType !== AgentType.ACADEMIC) {
      return null as any;
    }

    this.loggerService.log(`Academic agent processing query ${data.queryId}`);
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

      const result = await this.academicAgent.processQuery(researchQuery);

      const duration = Date.now() - startTime;
      await this.metricsService.timing('academic_agent.processing_time', duration);
      await this.metricsService.increment('academic_agent.queries_processed');
      
      this.loggerService.log(
        `Academic agent completed query ${data.queryId} in ${duration}ms with ${result.sources.length} sources`,
      );

      return result;
    } catch (error) {
      this.loggerService.error(
        `Academic agent failed for query ${data.queryId}`,
        error.stack,
      );
      await this.metricsService.increment('academic_agent.failures');
      throw error;
    }
  }
}