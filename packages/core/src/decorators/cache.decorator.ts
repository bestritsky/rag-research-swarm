export interface CacheOptions {
  ttl?: number;
  keyGenerator?: (...args: any[]) => string;
}

export function Cache(options: CacheOptions = {}) {
  const { ttl = 3600, keyGenerator } = options;

  return function (
    target: any,
    propertyName: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      if (!this.cache) {
        return originalMethod.apply(this, args);
      }

      const cacheKey = keyGenerator
        ? keyGenerator(...args)
        : `${target.constructor.name}:${propertyName}:${JSON.stringify(args)}`;

      const cached = await this.cache.get(cacheKey);
      if (cached !== null) {
        if (this.logger) {
          this.logger.debug(`Cache hit for ${cacheKey}`);
        }
        return cached;
      }

      const result = await originalMethod.apply(this, args);
      
      await this.cache.set(cacheKey, result, ttl);
      
      if (this.logger) {
        this.logger.debug(`Cache miss for ${cacheKey}, cached for ${ttl}s`);
      }

      return result;
    };

    return descriptor;
  };
}