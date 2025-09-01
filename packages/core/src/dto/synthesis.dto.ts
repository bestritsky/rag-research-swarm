import { SynthesisStrategy } from '../interfaces/synthesis.interface';

export class SynthesisRequestDto {
  queryId: string;
  strategy: SynthesisStrategy;
  maxLength?: number;
  includeConflicts: boolean;
  includeSources: boolean;
  confidenceThreshold: number;
}

export class SynthesizedResultDto {
  queryId: string;
  summary: string;
  consensusPoints: string[];
  keyInsights: string[];
  gaps: string[];
  recommendations: string[];
  confidence: number;
  totalSources: number;
}