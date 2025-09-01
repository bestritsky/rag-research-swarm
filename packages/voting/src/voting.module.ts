import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { VotingService } from './voting.service';
import { VotingProcessor } from './voting.processor';
import { ConfidenceVotingStrategy } from './strategies/confidence-voting.strategy';
import { WeightedVotingStrategy } from './strategies/weighted-voting.strategy';
import {
  QueueService,
  CacheService,
  MetricsService,
  LoggerService,
  QUEUE_NAMES,
} from '@research-swarm/core';

@Module({
  imports: [
    BullModule.registerQueue({ name: QUEUE_NAMES.VOTING }),
  ],
  providers: [
    VotingService,
    VotingProcessor,
    ConfidenceVotingStrategy,
    WeightedVotingStrategy,
    QueueService,
    CacheService,
    MetricsService,
    LoggerService,
  ],
  exports: [VotingService],
})
export class VotingModule {}