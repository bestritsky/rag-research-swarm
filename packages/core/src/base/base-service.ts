import { Logger } from '@nestjs/common';

export abstract class BaseService {
  protected readonly logger: Logger;

  constructor(protected readonly serviceName: string) {
    this.logger = new Logger(serviceName);
  }

  protected logInfo(message: string, context?: any): void {
    this.logger.log(message, context);
  }

  protected logError(message: string, trace?: string, context?: any): void {
    this.logger.error(message, trace, context);
  }

  protected logWarn(message: string, context?: any): void {
    this.logger.warn(message, context);
  }

  protected logDebug(message: string, context?: any): void {
    this.logger.debug(message, context);
  }

  protected async withRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    delayMs: number = 1000
  ): Promise<T> {
    let lastError: Error | undefined;

    for (let i = 0; i < maxRetries; i++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        this.logWarn(`Operation failed (attempt ${i + 1}/${maxRetries}): ${lastError.message}`);
        
        if (i < maxRetries - 1) {
          await this.delay(delayMs * Math.pow(2, i));
        }
      }
    }

    throw lastError;
  }

  protected async withTimeout<T>(
    operation: () => Promise<T>,
    timeoutMs: number
  ): Promise<T> {
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(`Operation timed out after ${timeoutMs}ms`)), timeoutMs);
    });

    return Promise.race([operation(), timeoutPromise]);
  }

  protected delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  protected async measurePerformance<T>(
    operation: () => Promise<T>,
    operationName: string
  ): Promise<{ result: T; duration: number }> {
    const startTime = Date.now();
    
    try {
      const result = await operation();
      const duration = Date.now() - startTime;
      
      this.logDebug(`${operationName} completed in ${duration}ms`);
      
      return { result, duration };
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logError(`${operationName} failed after ${duration}ms`, (error as Error).stack);
      throw error;
    }
  }
}