import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import {
  QUEUE_NAMES,
  ResearchQuery,
  LoggerService,
  MetricsService,
  AgentType,
} from '@research-swarm/core';
import { OrchestratorService } from '../services/orchestrator.service';
import { AgentManagerService } from '../services/agent-manager.service';

@Processor(QUEUE_NAMES.QUERY_PROCESSING)
export class OrchestrationProcessor {
  constructor(
    private readonly orchestratorService: OrchestratorService,
    private readonly agentManager: AgentManagerService,
    private readonly loggerService: LoggerService,
    private readonly metricsService: MetricsService,
  ) {}

  @Process('orchestrate')
  async handleOrchestration(job: Job<{
    query: ResearchQuery;
    recommendedAgents: AgentType[];
  }>) {
    const { query, recommendedAgents } = job.data;
    
    this.loggerService.log(`Starting orchestration for query ${query.id}`);
    const startTime = Date.now();

    try {
      // Get available agents
      const availableAgents = await this.agentManager.getAvailableAgents(recommendedAgents);
      
      if (availableAgents.length === 0) {
        throw new Error('No agents available for processing');
      }

      // Select best agents based on current load and performance
      const selectedAgents = await this.agentManager.selectBestAgents(
        recommendedAgents,
        Math.min(recommendedAgents.length, 10),
      );

      const agentTypes = selectedAgents.map(a => a.type);
      
      this.loggerService.log(
        `Selected ${agentTypes.length} agents for query ${query.id}: ${agentTypes.join(', ')}`,
      );

      // Execute orchestration
      const result = await this.orchestratorService.orchestrateQuery(query, agentTypes);

      // Update metrics
      const duration = Date.now() - startTime;
      await this.metricsService.timing('orchestration.total_time', duration);
      await this.metricsService.increment('orchestration.queries_processed');
      
      this.loggerService.log(
        `Orchestration completed for query ${query.id} in ${duration}ms with ${result.results.length} results`,
      );

      return result;
    } catch (error) {
      this.loggerService.error(`Orchestration failed for query ${query.id}`, error.stack);
      await this.metricsService.increment('orchestration.failures');
      throw error;
    }
  }
}