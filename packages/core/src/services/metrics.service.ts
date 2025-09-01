import { Injectable } from '@nestjs/common';
import { CacheService } from './cache.service';
import { LoggerService } from './logger.service';
import { REDIS_KEYS } from '../constants';
import { MetricsUtils } from '../utils/metrics.utils';

interface Metric {
  name: string;
  value: number;
  timestamp: Date;
  tags?: Record<string, string>;
}

@Injectable()
export class MetricsService {
  private metricsBuffer: Metric[] = [];
  private flushInterval: NodeJS.Timeout;

  constructor(
    private readonly cache: CacheService,
    private readonly logger: LoggerService
  ) {
    this.startFlushInterval();
  }

  private startFlushInterval(): void {
    this.flushInterval = setInterval(() => {
      this.flush().catch(error => {
        this.logger.error('Failed to flush metrics', error.stack);
      });
    }, 10000);
  }

  async record(name: string, value: number, tags?: Record<string, string>): Promise<void> {
    const metric: Metric = {
      name,
      value,
      timestamp: new Date(),
      tags,
    };

    this.metricsBuffer.push(metric);

    if (this.metricsBuffer.length >= 100) {
      await this.flush();
    }
  }

  async increment(name: string, value: number = 1): Promise<void> {
    const key = `${REDIS_KEYS.METRICS}:${name}`;
    await this.cache.increment(key);
  }

  async gauge(name: string, value: number): Promise<void> {
    const key = `${REDIS_KEYS.METRICS}:gauge:${name}`;
    await this.cache.set(key, value, 3600);
  }

  async timing(name: string, duration: number): Promise<void> {
    await this.record(`${name}.duration`, duration);
  }

  async getMetric(name: string): Promise<number | null> {
    const key = `${REDIS_KEYS.METRICS}:${name}`;
    const value = await this.cache.get<string>(key);
    return value ? parseInt(value) : null;
  }

  async getMetrics(pattern: string): Promise<Record<string, number>> {
    const metrics: Record<string, number> = {};
    return metrics;
  }

  async aggregateMetrics(
    name: string,
    window: number = 3600
  ): Promise<{
    count: number;
    sum: number;
    avg: number;
    min: number;
    max: number;
    p50: number;
    p95: number;
    p99: number;
  }> {
    const values: number[] = [];
    
    return {
      count: values.length,
      sum: values.reduce((a, b) => a + b, 0),
      avg: MetricsUtils.calculateAverage(values),
      min: Math.min(...values),
      max: Math.max(...values),
      p50: MetricsUtils.calculatePercentile(values, 50),
      p95: MetricsUtils.calculatePercentile(values, 95),
      p99: MetricsUtils.calculatePercentile(values, 99),
    };
  }

  private async flush(): Promise<void> {
    if (this.metricsBuffer.length === 0) return;

    const metrics = [...this.metricsBuffer];
    this.metricsBuffer = [];

    for (const metric of metrics) {
      const key = `${REDIS_KEYS.METRICS}:${metric.name}:${metric.timestamp.getTime()}`;
      await this.cache.set(key, metric, 86400);
    }

    this.logger.debug(`Flushed ${metrics.length} metrics`);
  }

  async shutdown(): Promise<void> {
    clearInterval(this.flushInterval);
    await this.flush();
  }
}