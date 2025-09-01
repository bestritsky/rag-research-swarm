import { Injectable } from '@nestjs/common';
import {
  BaseService,
  ResearchResult,
  ResearchFindings,
  ResearchSource,
  MetricsService,
  MetricsUtils,
} from '@research-swarm/core';

export interface AggregatedResult {
  queryId: string;
  totalResults: number;
  sources: ResearchSource[];
  findings: ResearchFindings;
  consensus: {
    level: number;
    agreements: string[];
    disagreements: string[];
  };
  confidence: {
    average: number;
    median: number;
    min: number;
    max: number;
    distribution: number[];
  };
  coverage: {
    domains: string[];
    languages: string[];
    timeRange: { start: Date; end: Date };
    geographies: string[];
  };
}

@Injectable()
export class ResultAggregatorService extends BaseService {
  constructor(private readonly metricsService: MetricsService) {
    super('ResultAggregatorService');
  }

  async aggregateResults(results: ResearchResult[]): Promise<AggregatedResult> {
    if (results.length === 0) {
      throw new Error('No results to aggregate');
    }

    const queryId = results[0].queryId;
    const startTime = Date.now();

    try {
      const aggregated: AggregatedResult = {
        queryId,
        totalResults: results.length,
        sources: this.aggregateSources(results),
        findings: this.aggregateFindings(results),
        consensus: this.calculateConsensus(results),
        confidence: this.calculateConfidenceMetrics(results),
        coverage: this.analyzeCoverage(results),
      };

      const duration = Date.now() - startTime;
      await this.metricsService.timing('aggregator.processing_time', duration);
      
      this.logInfo(`Aggregated ${results.length} results in ${duration}ms`);

      return aggregated;
    } catch (error) {
      this.logError('Failed to aggregate results', error.stack);
      throw error;
    }
  }

  private aggregateSources(results: ResearchResult[]): ResearchSource[] {
    const sourceMap = new Map<string, ResearchSource>();

    for (const result of results) {
      for (const source of result.sources) {
        const key = source.url || source.title;
        
        if (sourceMap.has(key)) {
          // Merge duplicate sources
          const existing = sourceMap.get(key)!;
          existing.relevance = Math.max(existing.relevance, source.relevance);
          existing.credibility = Math.max(existing.credibility, source.credibility);
          existing.citations = Math.max(existing.citations || 0, source.citations || 0);
        } else {
          sourceMap.set(key, { ...source });
        }
      }
    }

    // Sort by relevance and credibility
    return Array.from(sourceMap.values()).sort((a, b) => {
      const scoreA = a.relevance * 0.6 + a.credibility * 0.4;
      const scoreB = b.relevance * 0.6 + b.credibility * 0.4;
      return scoreB - scoreA;
    });
  }

  private aggregateFindings(results: ResearchResult[]): ResearchFindings {
    const allKeyPoints = new Set<string>();
    const allEvidence = new Set<string>();
    const allLimitations = new Set<string>();
    const allRecommendations = new Set<string>();
    const summaries: string[] = [];
    const confidences: number[] = [];

    for (const result of results) {
      const findings = result.findings;
      
      summaries.push(findings.summary);
      confidences.push(findings.confidence);
      
      findings.keyPoints.forEach(point => allKeyPoints.add(point));
      findings.evidence.forEach(ev => allEvidence.add(ev));
      findings.limitations.forEach(lim => allLimitations.add(lim));
      findings.recommendations.forEach(rec => allRecommendations.add(rec));
    }

    return {
      summary: this.synthesizeSummaries(summaries),
      keyPoints: Array.from(allKeyPoints).slice(0, 10),
      evidence: Array.from(allEvidence).slice(0, 15),
      confidence: MetricsUtils.calculateAverage(confidences),
      limitations: Array.from(allLimitations).slice(0, 5),
      recommendations: Array.from(allRecommendations).slice(0, 8),
    };
  }

  private synthesizeSummaries(summaries: string[]): string {
    if (summaries.length === 0) return '';
    if (summaries.length === 1) return summaries[0];

    // Simple approach: combine unique sentences
    const allSentences = new Set<string>();
    
    for (const summary of summaries) {
      const sentences = summary.match(/[^.!?]+[.!?]+/g) || [];
      sentences.forEach(s => allSentences.add(s.trim()));
    }

    // Take first 5 sentences
    return Array.from(allSentences).slice(0, 5).join(' ');
  }

  private calculateConsensus(results: ResearchResult[]): {
    level: number;
    agreements: string[];
    disagreements: string[];
  } {
    if (results.length < 2) {
      return {
        level: 1.0,
        agreements: [],
        disagreements: [],
      };
    }

    // Extract key points from all results
    const keyPointFrequency = new Map<string, number>();
    
    for (const result of results) {
      for (const point of result.findings.keyPoints) {
        keyPointFrequency.set(point, (keyPointFrequency.get(point) || 0) + 1);
      }
    }

    const totalAgents = results.length;
    const agreements: string[] = [];
    const disagreements: string[] = [];

    for (const [point, frequency] of keyPointFrequency.entries()) {
      const agreementRatio = frequency / totalAgents;
      
      if (agreementRatio >= 0.7) {
        agreements.push(point);
      } else if (agreementRatio <= 0.3) {
        disagreements.push(point);
      }
    }

    const consensusLevel = agreements.length / (agreements.length + disagreements.length) || 0.5;

    return {
      level: consensusLevel,
      agreements: agreements.slice(0, 5),
      disagreements: disagreements.slice(0, 3),
    };
  }

  private calculateConfidenceMetrics(results: ResearchResult[]): {
    average: number;
    median: number;
    min: number;
    max: number;
    distribution: number[];
  } {
    const confidences = results.map(r => r.confidence);

    return {
      average: MetricsUtils.calculateAverage(confidences),
      median: MetricsUtils.calculateMedian(confidences),
      min: Math.min(...confidences),
      max: Math.max(...confidences),
      distribution: this.calculateDistribution(confidences),
    };
  }

  private calculateDistribution(values: number[]): number[] {
    const buckets = [0, 0, 0, 0, 0]; // 0-0.2, 0.2-0.4, 0.4-0.6, 0.6-0.8, 0.8-1.0
    
    for (const value of values) {
      const bucketIndex = Math.min(Math.floor(value * 5), 4);
      buckets[bucketIndex]++;
    }

    return buckets;
  }

  private analyzeCoverage(results: ResearchResult[]): {
    domains: string[];
    languages: string[];
    timeRange: { start: Date; end: Date };
    geographies: string[];
  } {
    const domains = new Set<string>();
    const languages = new Set<string>();
    const dates: Date[] = [];
    const geographies = new Set<string>();

    for (const result of results) {
      // Extract domains from metadata
      if (result.metadata?.domains) {
        (result.metadata.domains as string[]).forEach(d => domains.add(d));
      }

      // Extract languages
      if (result.metadata?.language) {
        languages.add(result.metadata.language);
      }

      // Extract dates from sources
      for (const source of result.sources) {
        if (source.date) {
          dates.push(source.date);
        }
      }

      // Extract geographies if available
      if (result.metadata?.geography) {
        geographies.add(result.metadata.geography);
      }
    }

    const sortedDates = dates.sort((a, b) => a.getTime() - b.getTime());

    return {
      domains: Array.from(domains),
      languages: Array.from(languages),
      timeRange: {
        start: sortedDates[0] || new Date(),
        end: sortedDates[sortedDates.length - 1] || new Date(),
      },
      geographies: Array.from(geographies),
    };
  }

  async rankResults(results: ResearchResult[]): Promise<ResearchResult[]> {
    return results.sort((a, b) => {
      // Primary sort by confidence
      const confidenceDiff = b.confidence - a.confidence;
      if (Math.abs(confidenceDiff) > 0.1) {
        return confidenceDiff;
      }

      // Secondary sort by number of sources
      const sourcesDiff = b.sources.length - a.sources.length;
      if (sourcesDiff !== 0) {
        return sourcesDiff;
      }

      // Tertiary sort by processing time (faster is better)
      return a.processingTime - b.processingTime;
    });
  }
}