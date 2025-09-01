import { Injectable } from '@nestjs/common';
import {
  ResearchQuery,
  QueryComplexity,
  QueryDomain,
  BaseService,
  MetricsService,
  CacheService,
  AgentType,
} from '@research-swarm/core';
import { ComplexityAnalyzerService } from './complexity-analyzer.service';
import { DomainIdentifierService } from './domain-identifier.service';
import { KeywordExtractorService } from './keyword-extractor.service';

export interface ClassificationResult {
  query: ResearchQuery;
  complexity: QueryComplexity;
  domains: QueryDomain[];
  keywords: string[];
  language: string;
  recommendedAgents: AgentType[];
  estimatedTime: number;
  confidence: number;
}

@Injectable()
export class ClassifierService extends BaseService {
  constructor(
    private readonly complexityAnalyzer: ComplexityAnalyzerService,
    private readonly domainIdentifier: DomainIdentifierService,
    private readonly keywordExtractor: KeywordExtractorService,
    private readonly metricsService: MetricsService,
    private readonly cacheService: CacheService,
  ) {
    super('ClassifierService');
  }

  async classifyQuery(query: ResearchQuery): Promise<ClassificationResult> {
    this.logInfo(`Classifying query: ${query.id}`);
    const startTime = Date.now();

    const cacheKey = `classification:${query.id}`;
    const cached = await this.cacheService.get<ClassificationResult>(cacheKey);
    
    if (cached) {
      await this.metricsService.increment('classifier.cache_hits');
      return cached;
    }

    try {
      const [complexity, domains, keywords, language] = await Promise.all([
        this.complexityAnalyzer.analyzeComplexity(query.query),
        this.domainIdentifier.identifyDomains(query.query),
        this.keywordExtractor.extractKeywords(query.query),
        this.detectLanguage(query.query),
      ]);

      const recommendedAgents = this.selectAgents(complexity, domains, keywords);
      const estimatedTime = this.estimateProcessingTime(complexity, recommendedAgents.length);
      const confidence = this.calculateConfidence(complexity, domains, keywords);

      const result: ClassificationResult = {
        query: {
          ...query,
          complexity,
          domains,
          keywords,
          language,
        },
        complexity,
        domains,
        keywords,
        language,
        recommendedAgents,
        estimatedTime,
        confidence,
      };

      await this.cacheService.set(cacheKey, result, 3600);
      
      const duration = Date.now() - startTime;
      await this.metricsService.timing('classifier.processing_time', duration);
      await this.metricsService.increment('classifier.queries_processed');

      this.logInfo(`Query ${query.id} classified in ${duration}ms`);

      return result;
    } catch (error) {
      await this.metricsService.increment('classifier.errors');
      this.logError(`Failed to classify query ${query.id}`, error.stack);
      throw error;
    }
  }

  private async detectLanguage(text: string): Promise<string> {
    const commonWords = {
      en: ['the', 'is', 'at', 'which', 'on', 'and', 'a', 'an', 'as', 'are'],
      es: ['el', 'la', 'de', 'que', 'y', 'en', 'un', 'ser', 'se', 'no'],
      fr: ['le', 'de', 'un', 'être', 'et', 'à', 'il', 'avoir', 'ne', 'je'],
      de: ['der', 'die', 'und', 'in', 'den', 'von', 'zu', 'das', 'mit', 'sich'],
    };

    const words = text.toLowerCase().split(/\s+/);
    const scores: Record<string, number> = {};

    for (const [lang, langWords] of Object.entries(commonWords)) {
      scores[lang] = words.filter(word => langWords.includes(word)).length;
    }

    const detectedLang = Object.entries(scores).reduce((a, b) => 
      scores[a[0]] > scores[b[0]] ? a : b
    )[0];

    return detectedLang || 'en';
  }

  private selectAgents(
    complexity: QueryComplexity,
    domains: QueryDomain[],
    keywords: string[]
  ): AgentType[] {
    const agents: Set<AgentType> = new Set();

    agents.add(AgentType.ACADEMIC);
    agents.add(AgentType.OPEN_SOURCE);

    if (domains.includes(QueryDomain.TECHNICAL) || domains.includes(QueryDomain.ENGINEERING)) {
      agents.add(AgentType.PATENT);
      agents.add(AgentType.STANDARDS);
    }

    if (domains.includes(QueryDomain.SCIENTIFIC) || domains.includes(QueryDomain.MEDICAL)) {
      agents.add(AgentType.DATASET);
      agents.add(AgentType.META_ANALYSIS);
    }

    if (domains.includes(QueryDomain.ACADEMIC)) {
      agents.add(AgentType.CONFERENCE);
      agents.add(AgentType.EDUCATIONAL);
    }

    if (complexity === QueryComplexity.COMPLEX || complexity === QueryComplexity.EXPERT) {
      agents.add(AgentType.INTERNATIONAL);
      agents.add(AgentType.COMMUNITY);
    }

    if (keywords.some(kw => ['trend', 'latest', 'recent', 'new'].includes(kw.toLowerCase()))) {
      agents.add(AgentType.CONFERENCE);
      agents.add(AgentType.COMMUNITY);
    }

    return Array.from(agents);
  }

  private estimateProcessingTime(complexity: QueryComplexity, agentCount: number): number {
    const baseTime = {
      [QueryComplexity.SIMPLE]: 5000,
      [QueryComplexity.MODERATE]: 10000,
      [QueryComplexity.COMPLEX]: 20000,
      [QueryComplexity.EXPERT]: 30000,
    };

    return baseTime[complexity] + (agentCount * 2000);
  }

  private calculateConfidence(
    complexity: QueryComplexity,
    domains: QueryDomain[],
    keywords: string[]
  ): number {
    let confidence = 0.5;

    if (domains.length > 0) confidence += 0.2;
    if (keywords.length > 3) confidence += 0.15;
    if (complexity !== QueryComplexity.EXPERT) confidence += 0.15;

    return Math.min(confidence, 1.0);
  }
}