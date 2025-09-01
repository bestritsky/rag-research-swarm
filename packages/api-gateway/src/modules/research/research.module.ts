import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ResearchController } from './research.controller';
import { ResearchService } from './research.service';
import { QueueService, CacheService, MetricsService, LoggerService } from '@research-swarm/core';
import { QUEUE_NAMES } from '@research-swarm/core';

@Module({
  imports: [
    BullModule.registerQueue(
      { name: QUEUE_NAMES.QUERY_PROCESSING },
      { name: QUEUE_NAMES.AGENT_TASKS },
      { name: QUEUE_NAMES.VOTING },
      { name: QUEUE_NAMES.SYNTHESIS },
    ),
  ],
  controllers: [ResearchController],
  providers: [
    ResearchService,
    QueueService,
    CacheService,
    MetricsService,
    LoggerService,
  ],
  exports: [ResearchService],
})
export class ResearchModule {}