import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bull';

// Core modules
import { AppModule as ApiGatewayModule } from '@research-swarm/api-gateway';
import { QueryClassifierModule } from '@research-swarm/query-classifier';
import { OrchestratorModule } from '@research-swarm/orchestrator';
import { VotingModule } from '@research-swarm/voting';
import { SynthesisModule } from '@research-swarm/synthesis';

// Agent modules
import { AcademicAgentModule } from '@research-swarm/academic-agent';
import { OpenSourceAgentModule } from '@research-swarm/open-source-agent';

import configuration from './config/configuration';

@Module({
  imports: [
    // Global configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: ['.env', '.env.local'],
    }),

    // Redis/Bull configuration
    BullModule.forRoot({
      redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD,
        db: parseInt(process.env.REDIS_DB || '0'),
      },
      defaultJobOptions: {
        removeOnComplete: true,
        removeOnFail: false,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    }),

    // Core system modules
    ApiGatewayModule,
    QueryClassifierModule,
    OrchestratorModule,
    VotingModule,
    SynthesisModule,

    // Agent modules
    AcademicAgentModule,
    OpenSourceAgentModule,
  ],
})
export class AppModule {}