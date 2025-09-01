import { Injectable } from '@nestjs/common';
import { QueryDomain, BaseService } from '@research-swarm/core';

@Injectable()
export class DomainIdentifierService extends BaseService {
  private domainKeywords: Map<QueryDomain, string[]>;

  constructor() {
    super('DomainIdentifierService');
    this.initializeDomainKeywords();
  }

  private initializeDomainKeywords(): void {
    this.domainKeywords = new Map([
      [QueryDomain.ACADEMIC, [
        'research', 'study', 'paper', 'journal', 'thesis', 'dissertation',
        'publication', 'peer-reviewed', 'citation', 'bibliography', 'scholar',
        'university', 'professor', 'academic', 'literature',
      ]],
      [QueryDomain.TECHNICAL, [
        'code', 'programming', 'software', 'hardware', 'algorithm', 'data structure',
        'api', 'framework', 'library', 'development', 'debugging', 'optimization',
        'performance', 'architecture', 'system', 'implementation',
      ]],
      [QueryDomain.BUSINESS, [
        'market', 'business', 'revenue', 'profit', 'strategy', 'management',
        'finance', 'investment', 'startup', 'enterprise', 'customer', 'sales',
        'marketing', 'growth', 'roi', 'stakeholder', 'competitive',
      ]],
      [QueryDomain.SCIENTIFIC, [
        'experiment', 'hypothesis', 'theory', 'observation', 'data', 'analysis',
        'methodology', 'results', 'conclusion', 'evidence', 'empirical',
        'quantitative', 'qualitative', 'statistical', 'correlation',
      ]],
      [QueryDomain.MEDICAL, [
        'health', 'medical', 'disease', 'treatment', 'diagnosis', 'patient',
        'clinical', 'drug', 'therapy', 'symptom', 'medicine', 'healthcare',
        'hospital', 'doctor', 'pharmaceutical', 'pathology', 'epidemiology',
      ]],
      [QueryDomain.LEGAL, [
        'law', 'legal', 'regulation', 'compliance', 'court', 'judge', 'attorney',
        'contract', 'liability', 'jurisdiction', 'statute', 'precedent',
        'litigation', 'rights', 'policy', 'constitution',
      ]],
      [QueryDomain.ENGINEERING, [
        'engineering', 'design', 'construction', 'manufacturing', 'mechanical',
        'electrical', 'civil', 'chemical', 'structural', 'material',
        'prototype', 'testing', 'specification', 'tolerance', 'simulation',
      ]],
      [QueryDomain.GENERAL, [
        'what', 'how', 'why', 'when', 'where', 'who', 'explain', 'describe',
        'define', 'compare', 'difference', 'similar', 'example', 'overview',
      ]],
    ]);
  }

  async identifyDomains(query: string): Promise<QueryDomain[]> {
    const lowerQuery = query.toLowerCase();
    const domainScores = new Map<QueryDomain, number>();

    for (const [domain, keywords] of this.domainKeywords.entries()) {
      const score = this.calculateDomainScore(lowerQuery, keywords);
      if (score > 0) {
        domainScores.set(domain, score);
      }
    }

    const sortedDomains = Array.from(domainScores.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([domain]) => domain);

    const threshold = 0.1;
    const maxScore = domainScores.get(sortedDomains[0]) || 0;
    
    const significantDomains = sortedDomains.filter(domain => {
      const score = domainScores.get(domain) || 0;
      return score >= maxScore * threshold;
    });

    if (significantDomains.length === 0) {
      return [QueryDomain.GENERAL];
    }

    return significantDomains.slice(0, 3);
  }

  private calculateDomainScore(query: string, keywords: string[]): number {
    let score = 0;
    const words = query.split(/\s+/);

    for (const keyword of keywords) {
      if (query.includes(keyword)) {
        score += keyword.split(' ').length;
        
        const exactMatches = words.filter(word => 
          word === keyword || word.startsWith(keyword)
        ).length;
        score += exactMatches * 0.5;
      }
    }

    const contextBoost = this.getContextBoost(query);
    score *= contextBoost;

    return score;
  }

  private getContextBoost(query: string): number {
    let boost = 1.0;

    if (query.includes('?')) boost += 0.1;
    
    if (/\b(latest|recent|current|state.of.the.art)\b/i.test(query)) {
      boost += 0.2;
    }
    
    if (/\b(compare|versus|vs|difference)\b/i.test(query)) {
      boost += 0.15;
    }
    
    if (/\b(best|optimal|recommended|top)\b/i.test(query)) {
      boost += 0.1;
    }

    return boost;
  }
}