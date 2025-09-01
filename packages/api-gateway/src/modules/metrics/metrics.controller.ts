import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { MetricsService } from '@research-swarm/core';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('metrics')
@Controller('metrics')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get()
  @ApiOperation({ summary: 'Get system metrics' })
  @ApiResponse({ status: 200, description: 'Metrics retrieved successfully' })
  async getMetrics() {
    return {
      timestamp: new Date(),
      system: {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        cpu: process.cpuUsage(),
      },
      application: await this.getApplicationMetrics(),
    };
  }

  @Get('agents')
  @ApiOperation({ summary: 'Get agent metrics' })
  @ApiResponse({ status: 200, description: 'Agent metrics retrieved' })
  async getAgentMetrics() {
    return this.metricsService.getMetrics('agents:*');
  }

  @Get('queries')
  @ApiOperation({ summary: 'Get query metrics' })
  @ApiResponse({ status: 200, description: 'Query metrics retrieved' })
  async getQueryMetrics() {
    return {
      submitted: await this.metricsService.getMetric('queries.submitted'),
      completed: await this.metricsService.getMetric('queries.completed'),
      failed: await this.metricsService.getMetric('queries.failed'),
      averageTime: await this.metricsService.aggregateMetrics('queries.time'),
    };
  }

  private async getApplicationMetrics() {
    return {
      queries: {
        total: await this.metricsService.getMetric('queries.submitted') || 0,
        success: await this.metricsService.getMetric('queries.completed') || 0,
        failed: await this.metricsService.getMetric('queries.failed') || 0,
      },
      cache: {
        hits: await this.metricsService.getMetric('cache.hits') || 0,
        misses: await this.metricsService.getMetric('cache.misses') || 0,
      },
      feedback: {
        submitted: await this.metricsService.getMetric('feedback.submitted') || 0,
      },
    };
  }
}