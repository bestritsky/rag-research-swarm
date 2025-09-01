import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { AcademicAgentService } from './academic-agent.service';
import { AcademicAgentProcessor } from './academic-agent.processor';
import {
  QueueService,
  CacheService,
  MetricsService,
  LoggerService,
  QUEUE_NAMES,
} from '@research-swarm/core';

@Module({
  imports: [
    BullModule.registerQueue({ name: QUEUE_NAMES.AGENT_TASKS }),
  ],
  providers: [
    AcademicAgentService,
    AcademicAgentProcessor,
    QueueService,
    CacheService,
    MetricsService,
    LoggerService,
  ],
  exports: [AcademicAgentService],
})
export class AcademicAgentModule {}