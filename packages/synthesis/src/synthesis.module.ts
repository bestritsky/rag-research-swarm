import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { SynthesisService } from './synthesis.service';
import { SynthesisProcessor } from './synthesis.processor';
import {
  QueueService,
  CacheService,
  MetricsService,
  LoggerService,
  QUEUE_NAMES,
} from '@research-swarm/core';

@Module({
  imports: [
    BullModule.registerQueue({ name: QUEUE_NAMES.SYNTHESIS }),
  ],
  providers: [
    SynthesisService,
    SynthesisProcessor,
    QueueService,
    CacheService,
    MetricsService,
    LoggerService,
  ],
  exports: [SynthesisService],
})
export class SynthesisModule {}