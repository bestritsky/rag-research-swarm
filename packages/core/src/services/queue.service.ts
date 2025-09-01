import { Injectable } from '@nestjs/common';
import Bull, { Queue, Job, JobOptions } from 'bull';
import { QUEUE_NAMES } from '../constants';

@Injectable()
export class QueueService {
  private queues: Map<string, Queue> = new Map();

  constructor() {
    this.initializeQueues();
  }

  private initializeQueues(): void {
    const redisConfig = {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD,
      db: parseInt(process.env.REDIS_DB || '0'),
    };

    Object.values(QUEUE_NAMES).forEach(queueName => {
      const queue = new Bull(queueName, {
        redis: redisConfig,
        defaultJobOptions: {
          removeOnComplete: true,
          removeOnFail: false,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      });

      this.queues.set(queueName, queue);
    });
  }

  getQueue(name: string): Queue | undefined {
    return this.queues.get(name);
  }

  async addJob<T>(
    queueName: string,
    data: T,
    options?: JobOptions
  ): Promise<Job<T>> {
    const queue = this.getQueue(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    return queue.add(data, options);
  }

  async processQueue<T, R>(
    queueName: string,
    processor: (job: Job<T>) => Promise<R>,
    concurrency: number = 1
  ): Promise<void> {
    const queue = this.getQueue(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    queue.process(concurrency, processor);
  }

  async getJob<T>(queueName: string, jobId: string): Promise<Job<T> | null> {
    const queue = this.getQueue(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    return queue.getJob(jobId);
  }

  async getJobs<T>(
    queueName: string,
    status: 'completed' | 'waiting' | 'active' | 'delayed' | 'failed'
  ): Promise<Job<T>[]> {
    const queue = this.getQueue(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    switch (status) {
      case 'completed':
        return queue.getCompleted();
      case 'waiting':
        return queue.getWaiting();
      case 'active':
        return queue.getActive();
      case 'delayed':
        return queue.getDelayed();
      case 'failed':
        return queue.getFailed();
      default:
        return [];
    }
  }

  async cleanQueue(queueName: string, grace: number = 0): Promise<void> {
    const queue = this.getQueue(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    await queue.clean(grace);
  }

  async pauseQueue(queueName: string): Promise<void> {
    const queue = this.getQueue(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    await queue.pause();
  }

  async resumeQueue(queueName: string): Promise<void> {
    const queue = this.getQueue(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    await queue.resume();
  }

  async closeAll(): Promise<void> {
    const closePromises = Array.from(this.queues.values()).map(queue => queue.close());
    await Promise.all(closePromises);
  }
}