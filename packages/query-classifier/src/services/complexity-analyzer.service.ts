import { Injectable } from '@nestjs/common';
import { QueryComplexity, BaseService } from '@research-swarm/core';

@Injectable()
export class ComplexityAnalyzerService extends BaseService {
  constructor() {
    super('ComplexityAnalyzerService');
  }

  async analyzeComplexity(query: string): Promise<QueryComplexity> {
    const features = this.extractFeatures(query);
    const score = this.calculateComplexityScore(features);

    if (score < 0.3) return QueryComplexity.SIMPLE;
    if (score < 0.5) return QueryComplexity.MODERATE;
    if (score < 0.8) return QueryComplexity.COMPLEX;
    return QueryComplexity.EXPERT;
  }

  private extractFeatures(query: string): ComplexityFeatures {
    const words = query.split(/\s+/);
    const sentences = query.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    return {
      wordCount: words.length,
      sentenceCount: sentences.length,
      averageWordLength: words.reduce((sum, w) => sum + w.length, 0) / words.length,
      hasConditionals: /\b(if|when|where|while|unless|although)\b/i.test(query),
      hasComparisons: /\b(compare|versus|vs|than|better|worse)\b/i.test(query),
      hasMultipleConcepts: this.detectMultipleConcepts(query),
      technicalTermCount: this.countTechnicalTerms(query),
      questionCount: (query.match(/\?/g) || []).length,
      hasTemporalElements: /\b(recent|latest|current|historical|future|past)\b/i.test(query),
      requiresAnalysis: /\b(analyze|evaluate|assess|examine|investigate)\b/i.test(query),
    };
  }

  private calculateComplexityScore(features: ComplexityFeatures): number {
    let score = 0;

    score += Math.min(features.wordCount / 100, 0.2);
    score += Math.min(features.sentenceCount / 5, 0.1);
    score += Math.min(features.averageWordLength / 10, 0.1);
    
    if (features.hasConditionals) score += 0.1;
    if (features.hasComparisons) score += 0.15;
    if (features.hasMultipleConcepts) score += 0.2;
    if (features.technicalTermCount > 3) score += 0.15;
    if (features.questionCount > 1) score += 0.1;
    if (features.hasTemporalElements) score += 0.05;
    if (features.requiresAnalysis) score += 0.15;

    return Math.min(score, 1.0);
  }

  private detectMultipleConcepts(query: string): boolean {
    const connectors = ['and', 'or', 'as well as', 'along with', 'including', 'also'];
    const lowerQuery = query.toLowerCase();
    
    return connectors.some(conn => lowerQuery.includes(conn));
  }

  private countTechnicalTerms(query: string): number {
    const technicalTerms = [
      'algorithm', 'architecture', 'framework', 'protocol', 'implementation',
      'optimization', 'methodology', 'paradigm', 'infrastructure', 'mechanism',
      'synthesis', 'analysis', 'correlation', 'regression', 'hypothesis',
      'theorem', 'axiom', 'postulate', 'principle', 'model',
      'quantum', 'neural', 'genetic', 'blockchain', 'cryptographic',
      'distributed', 'concurrent', 'asynchronous', 'scalable', 'resilient',
    ];

    const lowerQuery = query.toLowerCase();
    return technicalTerms.filter(term => lowerQuery.includes(term)).length;
  }
}

interface ComplexityFeatures {
  wordCount: number;
  sentenceCount: number;
  averageWordLength: number;
  hasConditionals: boolean;
  hasComparisons: boolean;
  hasMultipleConcepts: boolean;
  technicalTermCount: number;
  questionCount: number;
  hasTemporalElements: boolean;
  requiresAnalysis: boolean;
}