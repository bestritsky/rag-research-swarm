import { validate, ValidationError } from 'class-validator';

export class ValidationUtils {
  static async validateDto<T extends object>(dto: T): Promise<ValidationError[]> {
    return validate(dto);
  }

  static formatValidationErrors(errors: ValidationError[]): string[] {
    return errors.flatMap(error => 
      Object.values(error.constraints || {})
    );
  }

  static isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  static isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  static sanitizeString(input: string, maxLength: number = 1000): string {
    return input
      .trim()
      .replace(/[<>]/g, '')
      .substring(0, maxLength);
  }
}