import { Injectable } from '@nestjs/common';
import pLimit from 'p-limit';
import pTimeout from 'p-timeout';
import pRetry from 'p-retry';
import {
  BaseService,
  ResearchQuery,
  ResearchResult,
  AgentType,
  QueueService,
  CacheService,
  MetricsService,
  QUEUE_NAMES,
  REDIS_KEYS,
  TIMEOUTS,
  VotingStrategy,
  SynthesisStrategy,
} from '@research-swarm/core';
import { AgentManagerService } from './agent-manager.service';
import { ResultAggregatorService } from './result-aggregator.service';

export interface OrchestrationPlan {
  queryId: string;
  agents: AgentType[];
  timeout: number;
  votingStrategy: VotingStrategy;
  synthesisStrategy: SynthesisStrategy;
  parallelLimit: number;
}

export interface OrchestrationResult {
  queryId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  results: ResearchResult[];
  votingResult?: any;
  synthesizedResult?: any;
  errors: string[];
  metrics: {
    totalTime: number;
    agentsCompleted: number;
    agentsFailed: number;
    averageAgentTime: number;
  };
}

@Injectable()
export class OrchestratorService extends BaseService {
  private orchestrations = new Map<string, OrchestrationResult>();

  constructor(
    private readonly agentManager: AgentManagerService,
    private readonly resultAggregator: ResultAggregatorService,
    private readonly queueService: QueueService,
    private readonly cacheService: CacheService,
    private readonly metricsService: MetricsService,
  ) {
    super('OrchestratorService');
  }

  async orchestrateQuery(
    query: ResearchQuery,
    agents: AgentType[],
  ): Promise<OrchestrationResult> {
    const startTime = Date.now();
    this.logInfo(`Starting orchestration for query ${query.id}`);

    const plan: OrchestrationPlan = {
      queryId: query.id,
      agents,
      timeout: query.timeout || TIMEOUTS.AGENT_PROCESSING,
      votingStrategy: VotingStrategy.CONFIDENCE_BASED,
      synthesisStrategy: SynthesisStrategy.HIERARCHICAL,
      parallelLimit: 5,
    };

    const result: OrchestrationResult = {
      queryId: query.id,
      status: 'processing',
      results: [],
      errors: [],
      metrics: {
        totalTime: 0,
        agentsCompleted: 0,
        agentsFailed: 0,
        averageAgentTime: 0,
      },
    };

    this.orchestrations.set(query.id, result);

    try {
      // Execute agents in parallel with concurrency limit
      const limit = pLimit(plan.parallelLimit);
      const agentPromises = agents.map(agentType =>
        limit(() => this.executeAgent(query, agentType, plan.timeout))
      );

      const agentResults = await Promise.allSettled(agentPromises);

      // Process agent results
      for (const [index, agentResult] of agentResults.entries()) {
        if (agentResult.status === 'fulfilled') {
          result.results.push(agentResult.value);
          result.metrics.agentsCompleted++;
        } else {
          result.errors.push(`Agent ${agents[index]} failed: ${agentResult.reason}`);
          result.metrics.agentsFailed++;
          this.logError(`Agent ${agents[index]} failed`, agentResult.reason);
        }
      }

      // Only proceed to voting if we have enough results
      if (result.results.length >= 2) {
        // Trigger voting
        const votingJob = await this.queueService.addJob(
          QUEUE_NAMES.VOTING,
          {
            queryId: query.id,
            results: result.results,
            strategy: plan.votingStrategy,
            criteria: {
              minimumVotes: 2,
              minimumConfidence: 0.5,
              timeoutMs: TIMEOUTS.VOTING_COLLECTION,
              strategy: plan.votingStrategy,
            },
          },
          { priority: 2 },
        );

        // Wait for voting to complete
        const votingResult = await this.waitForJobCompletion(String(votingJob.id), QUEUE_NAMES.VOTING);
        result.votingResult = votingResult;

        // Trigger synthesis
        const synthesisJob = await this.queueService.addJob(
          QUEUE_NAMES.SYNTHESIS,
          {
            queryId: query.id,
            results: result.results,
            votingResult,
            strategy: plan.synthesisStrategy,
            config: {
              strategy: plan.synthesisStrategy,
              maxLength: 5000,
              includeConflicts: true,
              includeSources: true,
              confidenceThreshold: 0.5,
            },
          },
          { priority: 1 },
        );

        // Wait for synthesis to complete
        const synthesizedResult = await this.waitForJobCompletion(
          String(synthesisJob.id),
          QUEUE_NAMES.SYNTHESIS,
        );
        result.synthesizedResult = synthesizedResult;
      } else {
        result.status = 'failed';
        result.errors.push('Insufficient results for voting and synthesis');
      }

      // Calculate final metrics
      const totalTime = Date.now() - startTime;
      result.metrics.totalTime = totalTime;
      result.metrics.averageAgentTime = result.results.length > 0
        ? result.results.reduce((sum, r) => sum + r.processingTime, 0) / result.results.length
        : 0;

      result.status = 'completed';

      // Cache the final result
      await this.cacheService.set(
        `${REDIS_KEYS.RESULTS}:${query.id}:orchestration`,
        result,
        86400,
      );

      // Update metrics
      await this.metricsService.timing('orchestration.total_time', totalTime);
      await this.metricsService.gauge('orchestration.agents_used', agents.length);
      await this.metricsService.increment('orchestration.completed');

      this.logInfo(`Orchestration completed for query ${query.id} in ${totalTime}ms`);

      return result;
    } catch (error) {
      result.status = 'failed';
      result.errors.push(error.message);
      
      await this.metricsService.increment('orchestration.failed');
      this.logError(`Orchestration failed for query ${query.id}`, error.stack);
      
      throw error;
    } finally {
      this.orchestrations.delete(query.id);
    }
  }

  private async executeAgent(
    query: ResearchQuery,
    agentType: AgentType,
    timeout: number,
  ): Promise<ResearchResult> {
    const executeWithRetry = async () => {
      const job = await this.queueService.addJob(
        QUEUE_NAMES.AGENT_TASKS,
        {
          queryId: query.id,
          query: query.query,
          agentType,
          complexity: query.complexity,
          domains: query.domains,
          keywords: query.keywords,
          language: query.language,
        },
        {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          timeout,
        },
      );

      return this.waitForJobCompletion(String(job.id), QUEUE_NAMES.AGENT_TASKS);
    };

    return pTimeout(
      pRetry(executeWithRetry, {
        retries: 2,
        onFailedAttempt: error => {
          this.logWarn(
            `Agent ${agentType} attempt ${error.attemptNumber} failed: ${error.message}`,
          );
        },
      }),
      timeout,
      `Agent ${agentType} timed out after ${timeout}ms`,
    );
  }

  private async waitForJobCompletion(jobId: string, queueName: string): Promise<any> {
    const checkInterval = 500;
    const maxAttempts = 120; // 60 seconds max wait
    let attempts = 0;

    while (attempts < maxAttempts) {
      const job = await this.queueService.getJob(queueName, jobId);
      
      if (!job) {
        throw new Error(`Job ${jobId} not found in queue ${queueName}`);
      }

      const state = await job.getState();
      
      if (state === 'completed') {
        return job.returnvalue;
      } else if (state === 'failed') {
        throw new Error(`Job ${jobId} failed: ${job.failedReason}`);
      }

      await this.delay(checkInterval);
      attempts++;
    }

    throw new Error(`Job ${jobId} did not complete within timeout`);
  }

  async getOrchestrationStatus(queryId: string): Promise<OrchestrationResult | null> {
    // Check active orchestrations
    const active = this.orchestrations.get(queryId);
    if (active) {
      return active;
    }

    // Check cache
    const cached = await this.cacheService.get<OrchestrationResult>(
      `${REDIS_KEYS.RESULTS}:${queryId}:orchestration`,
    );
    
    return cached;
  }

  async cancelOrchestration(queryId: string): Promise<boolean> {
    const orchestration = this.orchestrations.get(queryId);
    
    if (!orchestration) {
      return false;
    }

    orchestration.status = 'failed';
    orchestration.errors.push('Orchestration cancelled by user');
    
    // Clean up any pending jobs
    const queues = [QUEUE_NAMES.AGENT_TASKS, QUEUE_NAMES.VOTING, QUEUE_NAMES.SYNTHESIS];
    
    for (const queueName of queues) {
      const jobs = await this.queueService.getJobs(queueName, 'waiting');
      for (const job of jobs) {
        if ((job.data as any).queryId === queryId) {
          await job.remove();
        }
      }
    }

    this.orchestrations.delete(queryId);
    this.logInfo(`Orchestration cancelled for query ${queryId}`);
    
    return true;
  }
}