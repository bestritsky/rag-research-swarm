export function MeasurePerformance(metricName?: string) {
  return function (
    target: any,
    propertyName: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const startTime = Date.now();
      const name = metricName || `${target.constructor.name}.${propertyName}`;

      try {
        const result = await originalMethod.apply(this, args);
        const duration = Date.now() - startTime;
        
        if (this.logger) {
          this.logger.debug(`${name} completed in ${duration}ms`);
        }
        
        if (this.metrics) {
          await this.metrics.timing(name, duration);
        }
        
        return result;
      } catch (error) {
        const duration = Date.now() - startTime;
        
        if (this.logger) {
          this.logger.error(`${name} failed after ${duration}ms`, error);
        }
        
        throw error;
      }
    };

    return descriptor;
  };
}