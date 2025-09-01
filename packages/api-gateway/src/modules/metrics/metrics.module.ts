import { Module } from '@nestjs/common';
import { MetricsController } from './metrics.controller';
import { MetricsService, CacheService, LoggerService } from '@research-swarm/core';

@Module({
  controllers: [MetricsController],
  providers: [MetricsService, CacheService, LoggerService],
  exports: [MetricsService],
})
export class MetricsModule {}