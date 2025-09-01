import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { LoggerService } from '@research-swarm/core';
import * as express from 'express';
import { createBullBoard } from 'bull-board';
import { BullAdapter } from 'bull-board/bullAdapter';
import * as Bull from 'bull';

async function bootstrap() {
  console.log('🚀 Starting Research Swarm System...');
  
  const app = await NestFactory.create(AppModule, {
    logger: new LoggerService(),
  });

  const configService = app.get(ConfigService);

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // CORS configuration
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') || '*',
    credentials: true,
  });

  // Bull Board setup for queue monitoring
  const serverAdapter = require('bull-board/api');
  const queues = [
    'query-processing',
    'agent-tasks',
    'voting',
    'synthesis',
    'intelligence',
  ].map(name => 
    new BullAdapter(new Bull(name, {
      redis: {
        host: configService.get('redis.host'),
        port: configService.get('redis.port'),
        password: configService.get('redis.password'),
      },
    }))
  );

  const { router } = createBullBoard(queues);
  app.use('/admin/queues', router);

  const port = configService.get('port') || 3000;
  await app.listen(port);

  console.log(`
  ========================================
  🌟 Research Swarm System Started Successfully!
  ========================================
  
  📡 API Gateway: http://localhost:${port}
  📊 API Documentation: http://localhost:${port}/api
  🎯 Queue Dashboard: http://localhost:${port}/admin/queues
  🔧 Health Check: http://localhost:${port}/health
  
  🤖 Active Agents:
     - Academic Research Agent ✅
     - Open Source Agent ✅
     - (More agents coming soon...)
  
  🔄 Services Running:
     - Query Classification ✅
     - Orchestration ✅
     - Voting System ✅
     - Synthesis Engine ✅
  
  ========================================
  Ready to process research queries!
  ========================================
  `);
}

bootstrap().catch(error => {
  console.error('❌ Failed to start Research Swarm:', error);
  process.exit(1);
});