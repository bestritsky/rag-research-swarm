import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { CacheService, QueueService, LoggerService } from '@research-swarm/core';

@Module({
  controllers: [HealthController],
  providers: [HealthService, CacheService, QueueService, LoggerService],
})
export class HealthModule {}