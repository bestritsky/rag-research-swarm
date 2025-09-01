import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { OrchestratorService } from './services/orchestrator.service';
import { AgentManagerService } from './services/agent-manager.service';
import { ResultAggregatorService } from './services/result-aggregator.service';
import { OrchestrationProcessor } from './processors/orchestration.processor';
import {
  QueueService,
  CacheService,
  MetricsService,
  LoggerService,
  QUEUE_NAMES,
} from '@research-swarm/core';

@Module({
  imports: [
    BullModule.registerQueue(
      { name: QUEUE_NAMES.AGENT_TASKS },
      { name: QUEUE_NAMES.VOTING },
      { name: QUEUE_NAMES.SYNTHESIS },
    ),
  ],
  providers: [
    OrchestratorService,
    AgentManagerService,
    ResultAggregatorService,
    OrchestrationProcessor,
    QueueService,
    CacheService,
    MetricsService,
    LoggerService,
  ],
  exports: [
    OrchestratorService,
    AgentManagerService,
    ResultAggregatorService,
  ],
})
export class OrchestratorModule {}