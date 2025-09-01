export class MetricsUtils {
  static calculateAverage(values: number[]): number {
    if (values.length === 0) return 0;
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  }

  static calculateMedian(values: number[]): number {
    if (values.length === 0) return 0;
    
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    
    if (sorted.length % 2 === 0) {
      return (sorted[middle - 1] + sorted[middle]) / 2;
    }
    
    return sorted[middle];
  }

  static calculatePercentile(values: number[], percentile: number): number {
    if (values.length === 0) return 0;
    
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    
    return sorted[Math.max(0, index)];
  }

  static calculateStandardDeviation(values: number[]): number {
    const avg = this.calculateAverage(values);
    const squareDiffs = values.map(value => Math.pow(value - avg, 2));
    const avgSquareDiff = this.calculateAverage(squareDiffs);
    
    return Math.sqrt(avgSquareDiff);
  }

  static exponentialMovingAverage(
    values: number[],
    smoothingFactor: number = 0.2
  ): number[] {
    if (values.length === 0) return [];
    
    const ema: number[] = [values[0]];
    
    for (let i = 1; i < values.length; i++) {
      ema.push(values[i] * smoothingFactor + ema[i - 1] * (1 - smoothingFactor));
    }
    
    return ema;
  }
}