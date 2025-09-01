import { validate } from 'class-validator';

export function Validate() {
  return function (
    target: any,
    propertyName: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      for (const arg of args) {
        if (typeof arg === 'object' && arg !== null) {
          const errors = await validate(arg);
          
          if (errors.length > 0) {
            const errorMessages = errors
              .map(error => Object.values(error.constraints || {}).join(', '))
              .join('; ');
            
            throw new Error(`Validation failed: ${errorMessages}`);
          }
        }
      }

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}