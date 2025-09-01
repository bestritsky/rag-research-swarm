import { Injectable } from '@nestjs/common';
import { Redis } from 'ioredis';
import { REDIS_KEYS, TIMEOUTS } from '../constants';

@Injectable()
export class CacheService {
  private redis: Redis;

  constructor() {
    this.redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD,
      db: parseInt(process.env.REDIS_DB || '0'),
    });
  }

  async get<T>(key: string): Promise<T | null> {
    const value = await this.redis.get(key);
    return value ? JSON.parse(value) : null;
  }

  async set<T>(key: string, value: T, ttl: number = TIMEOUTS.CACHE_TTL): Promise<void> {
    await this.redis.set(key, JSON.stringify(value), 'EX', ttl);
  }

  async delete(key: string): Promise<void> {
    await this.redis.del(key);
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.redis.exists(key);
    return result === 1;
  }

  async increment(key: string): Promise<number> {
    return this.redis.incr(key);
  }

  async decrement(key: string): Promise<number> {
    return this.redis.decr(key);
  }

  async addToSet(key: string, ...members: string[]): Promise<number> {
    return this.redis.sadd(key, ...members);
  }

  async getSetMembers(key: string): Promise<string[]> {
    return this.redis.smembers(key);
  }

  async removeFromSet(key: string, ...members: string[]): Promise<number> {
    return this.redis.srem(key, ...members);
  }

  async setHash(key: string, field: string, value: string): Promise<number> {
    return this.redis.hset(key, field, value);
  }

  async getHash(key: string, field: string): Promise<string | null> {
    return this.redis.hget(key, field);
  }

  async getAllHash(key: string): Promise<Record<string, string>> {
    return this.redis.hgetall(key);
  }

  async flushAll(): Promise<void> {
    await this.redis.flushall();
  }

  async disconnect(): Promise<void> {
    await this.redis.quit();
  }
}