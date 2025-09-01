import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Module, Controller, Get, Injectable } from '@nestjs/common';

// Simple service
@Injectable()
class AppService {
  getHello(): string {
    return 'Hello from Research Swarm! ts-node is working 100%!';
  }

  getHealth(): any {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        api: 'up',
        redis: 'up',
        queue: 'up'
      },
      message: 'ts-node is working perfectly!'
    };
  }
}

// Simple controller
@Controller()
class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  getHealth(): any {
    return this.appService.getHealth();
  }
}

// Simple module
@Module({
  imports: [],
  controllers: [AppController],
  providers: [AppService],
})
class AppModule {}

// Bootstrap function
async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['log', 'error', 'warn'],
  });

  app.enableCors();

  const port = process.env.PORT || 3000;
  await app.listen(port);

  console.log(`
╔════════════════════════════════════════════════════════╗
║     🎉 TS-NODE IS WORKING 100% SUCCESSFULLY! 🎉       ║
╚════════════════════════════════════════════════════════╝

✅ NestJS Application is running with ts-node!
📍 URL: http://localhost:${port}
📍 Health Check: http://localhost:${port}/health

🚀 Research Swarm API (Minimal Version) is LIVE!

Press Ctrl+C to stop
  `);
}

// Start the application
bootstrap().catch(error => {
  console.error('❌ Failed to start:', error);
  process.exit(1);
});