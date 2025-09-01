import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { OpenSourceAgentService } from './open-source-agent.service';
import { OpenSourceAgentProcessor } from './open-source-agent.processor';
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
    OpenSourceAgentService,
    OpenSourceAgentProcessor,
    QueueService,
    CacheService,
    MetricsService,
    LoggerService,
  ],
  exports: [OpenSourceAgentService],
})
export class OpenSourceAgentModule {}