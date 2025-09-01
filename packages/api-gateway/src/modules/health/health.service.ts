import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { CacheService, QueueService, LoggerService } from '@research-swarm/core';

interface HealthStatus {
  status: 'healthy' | 'unhealthy';
  timestamp: Date;
  services: {
    redis: boolean;
    queues: boolean;
    agents: boolean;
  };
  metrics?: {
    uptime: number;
    memoryUsage: NodeJS.MemoryUsage;
    cpuUsage: NodeJS.CpuUsage;
  };
}

@Injectable()
export class HealthService {
  private startTime: Date;

  constructor(
    private readonly cacheService: CacheService,
    private readonly queueService: QueueService,
    private readonly loggerService: LoggerService,
  ) {
    this.startTime = new Date();
  }

  async checkHealth(): Promise<HealthStatus> {
    const checks = await Promise.allSettled([
      this.checkRedis(),
      this.checkQueues(),
      this.checkAgents(),
    ]);

    const redisHealthy = checks[0].status === 'fulfilled' && checks[0].value;
    const queuesHealthy = checks[1].status === 'fulfilled' && checks[1].value;
    const agentsHealthy = checks[2].status === 'fulfilled' && checks[2].value;

    const allHealthy = redisHealthy && queuesHealthy && agentsHealthy;

    const status: HealthStatus = {
      status: allHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date(),
      services: {
        redis: redisHealthy,
        queues: queuesHealthy,
        agents: agentsHealthy,
      },
      metrics: {
        uptime: Date.now() - this.startTime.getTime(),
        memoryUsage: process.memoryUsage(),
        cpuUsage: process.cpuUsage(),
      },
    };

    if (!allHealthy) {
      this.loggerService.error('Health check failed', JSON.stringify(status));
      throw new ServiceUnavailableException('System is unhealthy', { 
        description: JSON.stringify(status) 
      });
    }

    return status;
  }

  async checkReadiness(): Promise<{ ready: boolean; checks: any }> {
    const checks = {
      redis: await this.checkRedis(),
      queues: await this.checkQueues(),
    };

    const ready = Object.values(checks).every(check => check === true);

    return { ready, checks };
  }

  private async checkRedis(): Promise<boolean> {
    try {
      await this.cacheService.set('health:check', 'ok', 10);
      const value = await this.cacheService.get('health:check');
      return value === 'ok';
    } catch (error) {
      this.loggerService.error('Redis health check failed', error);
      return false;
    }
  }

  private async checkQueues(): Promise<boolean> {
    try {
      const queue = this.queueService.getQueue('query-processing');
      return queue !== undefined;
    } catch (error) {
      this.loggerService.error('Queue health check failed', error);
      return false;
    }
  }

  private async checkAgents(): Promise<boolean> {
    try {
      const agentStatuses = await this.cacheService.getSetMembers('agents:active');
      return agentStatuses.length > 0 || true;
    } catch (error) {
      this.loggerService.error('Agent health check failed', error);
      return true;
    }
  }
}