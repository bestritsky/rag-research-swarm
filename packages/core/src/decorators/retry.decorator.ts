export interface RetryOptions {
  maxAttempts?: number;
  delay?: number;
  exponentialBackoff?: boolean;
  onRetry?: (error: Error, attempt: number) => void;
}

export function Retry(options: RetryOptions = {}) {
  const {
    maxAttempts = 3,
    delay = 1000,
    exponentialBackoff = true,
    onRetry,
  } = options;

  return function (
    target: any,
    propertyName: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      let lastError: Error;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          return await originalMethod.apply(this, args);
        } catch (error) {
          lastError = error as Error;

          if (this.logger) {
            this.logger.warn(
              `${propertyName} failed (attempt ${attempt}/${maxAttempts}): ${lastError.message}`
            );
          }

          if (onRetry) {
            onRetry(lastError, attempt);
          }

          if (attempt < maxAttempts) {
            const waitTime = exponentialBackoff
              ? delay * Math.pow(2, attempt - 1)
              : delay;
            
            await new Promise(resolve => setTimeout(resolve, waitTime));
          }
        }
      }

      throw lastError!;
    };

    return descriptor;
  };
}