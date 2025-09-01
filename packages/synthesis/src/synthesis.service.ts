import { Injectable } from '@nestjs/common';
import {
  BaseService,
  ISynthesisService,
  ResearchResult,
  VotingResult,
  SynthesisConfig,
  SynthesizedResult,
  ConflictResolution,
  SynthesisStrategy,
  CacheService,
  MetricsService,
  TextUtils,
  REDIS_KEYS,
} from '@research-swarm/core';

@Injectable()
export class SynthesisService extends BaseService implements ISynthesisService {
  constructor(
    private readonly cacheService: CacheService,
    private readonly metricsService: MetricsService,
  ) {
    super('SynthesisService');
  }

  async synthesize(
    results: ResearchResult[],
    voting: VotingResult,
    config: SynthesisConfig,
  ): Promise<SynthesizedResult> {
    const startTime = Date.now();
    this.logInfo(`Synthesizing ${results.length} results for query ${voting.queryId}`);

    try {
      // Filter results based on voting winners
      const winningResults = results.filter(r => 
        voting.winningResults.includes(`${r.queryId}-${r.agentId}`)
      );

      // Extract and merge findings
      const consensusPoints = this.extractConsensusPoints(winningResults);
      const keyInsights = this.extractKeyInsights(winningResults);
      const conflicts = config.includeConflicts 
        ? await this.resolveConflicts(results) 
        : [];
      const gaps = this.identifyGaps(winningResults);
      const recommendations = this.generateRecommendations(winningResults, voting);

      // Generate summary based on strategy
      const summary = await this.generateSummary(
        winningResults,
        config.strategy,
        config.maxLength,
      );

      // Compile sources if requested
      const sources = config.includeSources 
        ? this.compileSources(winningResults)
        : [];

      // Calculate overall confidence
      const confidence = this.calculateSynthesisConfidence(winningResults, voting);

      const synthesizedResult: SynthesizedResult = {
        queryId: voting.queryId,
        summary,
        detailedFindings: {
          consensusPoints,
          keyInsights,
          controversies: conflicts,
          gaps,
          recommendations,
        },
        sources: sources.slice(0, 20),
        confidence,
        metadata: {
          totalSources: sources.length,
          agentsContributed: winningResults.length,
          synthesisTime: Date.now() - startTime,
          strategy: config.strategy,
        },
      };

      // Cache the result
      await this.cacheService.set(
        `${REDIS_KEYS.RESULTS}:synthesis:${voting.queryId}`,
        synthesizedResult,
        86400,
      );

      await this.metricsService.timing('synthesis.processing_time', synthesizedResult.metadata.synthesisTime);
      await this.metricsService.increment('synthesis.completed');
      
      this.logInfo(
        `Synthesis completed for query ${voting.queryId} in ${synthesizedResult.metadata.synthesisTime}ms`,
      );

      return synthesizedResult;
    } catch (error) {
      this.logError(`Synthesis failed for query ${voting.queryId}`, error.stack);
      await this.metricsService.increment('synthesis.failures');
      throw error;
    }
  }

  async resolveConflicts(results: ResearchResult[]): Promise<ConflictResolution[]> {
    const conflicts: ConflictResolution[] = [];
    const topicViews = new Map<string, Array<{ agentId: string; view: string; confidence: number }>>();

    // Group findings by topic
    for (const result of results) {
      for (const point of result.findings.keyPoints) {
        const topic = this.extractTopic(point);
        
        if (!topicViews.has(topic)) {
          topicViews.set(topic, []);
        }
        
        topicViews.get(topic)!.push({
          agentId: result.agentId,
          view: point,
          confidence: result.confidence,
        });
      }
    }

    // Identify conflicts
    for (const [topic, views] of topicViews.entries()) {
      if (views.length > 1) {
        const hasConflict = this.detectConflict(views.map(v => v.view));
        
        if (hasConflict) {
          const resolution: ConflictResolution = {
            topic,
            conflictingViews: views,
            resolution: this.proposeResolution(views),
            rationale: this.generateConflictRationale(views),
          };
          
          conflicts.push(resolution);
        }
      }
    }

    return conflicts.slice(0, 5); // Return top 5 conflicts
  }

  async extractKeyInsights(results: ResearchResult[]): Promise<string[]> {
    const insights = new Set<string>();
    const insightScores = new Map<string, number>();

    for (const result of results) {
      // Extract high-confidence findings
      if (result.confidence > 0.7) {
        for (const point of result.findings.keyPoints) {
          const normalizedPoint = this.normalizeInsight(point);
          const currentScore = insightScores.get(normalizedPoint) || 0;
          insightScores.set(normalizedPoint, currentScore + result.confidence);
          insights.add(point);
        }
      }

      // Extract evidence-backed findings
      for (const evidence of result.findings.evidence) {
        if (evidence.includes('citation') || evidence.includes('study') || evidence.includes('research')) {
          insights.add(evidence);
        }
      }
    }

    // Sort insights by score and return top ones
    const sortedInsights = Array.from(insights).sort((a, b) => {
      const scoreA = insightScores.get(this.normalizeInsight(a)) || 0;
      const scoreB = insightScores.get(this.normalizeInsight(b)) || 0;
      return scoreB - scoreA;
    });

    return sortedInsights.slice(0, 10);
  }

  async generateNarrative(synthesized: SynthesizedResult): Promise<string> {
    const sections: string[] = [];

    // Introduction
    sections.push(`Research Query Analysis: ${synthesized.queryId}`);
    sections.push('');

    // Executive Summary
    sections.push('## Executive Summary');
    sections.push(synthesized.summary);
    sections.push('');

    // Key Findings
    if (synthesized.detailedFindings.keyInsights.length > 0) {
      sections.push('## Key Insights');
      for (const insight of synthesized.detailedFindings.keyInsights) {
        sections.push(`- ${insight}`);
      }
      sections.push('');
    }

    // Consensus Points
    if (synthesized.detailedFindings.consensusPoints.length > 0) {
      sections.push('## Areas of Agreement');
      for (const point of synthesized.detailedFindings.consensusPoints) {
        sections.push(`- ${point}`);
      }
      sections.push('');
    }

    // Controversies
    if (synthesized.detailedFindings.controversies.length > 0) {
      sections.push('## Areas of Disagreement');
      for (const controversy of synthesized.detailedFindings.controversies) {
        sections.push(`### ${controversy.topic}`);
        sections.push(controversy.resolution);
        sections.push('');
      }
    }

    // Recommendations
    if (synthesized.detailedFindings.recommendations.length > 0) {
      sections.push('## Recommendations');
      for (const rec of synthesized.detailedFindings.recommendations) {
        sections.push(`- ${rec}`);
      }
      sections.push('');
    }

    // Confidence and Metadata
    sections.push('## Analysis Metadata');
    sections.push(`- Overall Confidence: ${(synthesized.confidence * 100).toFixed(1)}%`);
    sections.push(`- Sources Analyzed: ${synthesized.metadata.totalSources}`);
    sections.push(`- Contributing Agents: ${synthesized.metadata.agentsContributed}`);
    sections.push(`- Processing Time: ${synthesized.metadata.synthesisTime}ms`);

    return sections.join('\n');
  }

  private extractConsensusPoints(results: ResearchResult[]): string[] {
    const pointFrequency = new Map<string, number>();

    // Count frequency of similar points
    for (const result of results) {
      for (const point of result.findings.keyPoints) {
        const normalized = this.normalizeInsight(point);
        pointFrequency.set(normalized, (pointFrequency.get(normalized) || 0) + 1);
      }
    }

    // Filter points that appear in majority of results
    const threshold = results.length * 0.6;
    const consensusPoints: string[] = [];

    for (const [point, frequency] of pointFrequency.entries()) {
      if (frequency >= threshold) {
        // Find the original point (not normalized)
        for (const result of results) {
          const original = result.findings.keyPoints.find(p => 
            this.normalizeInsight(p) === point
          );
          if (original) {
            consensusPoints.push(original);
            break;
          }
        }
      }
    }

    return consensusPoints.slice(0, 10);
  }

  private identifyGaps(results: ResearchResult[]): string[] {
    const gaps: string[] = [];
    const allLimitations = new Set<string>();

    // Collect all limitations
    for (const result of results) {
      result.findings.limitations.forEach(lim => allLimitations.add(lim));
    }

    // Identify common gaps
    if (allLimitations.size > 0) {
      gaps.push('Research limitations identified across sources');
    }

    // Check for missing domain coverage
    const agentTypes = new Set(results.map(r => r.agentType));
    if (agentTypes.size < 5) {
      gaps.push('Limited perspective diversity - consider additional expert agents');
    }

    // Check for recency
    const recentSources = results.filter(r => {
      const recent = r.sources.some(s => {
        if (s.date) {
          const yearDiff = new Date().getFullYear() - new Date(s.date).getFullYear();
          return yearDiff <= 2;
        }
        return false;
      });
      return recent;
    });

    if (recentSources.length < results.length * 0.3) {
      gaps.push('Limited recent research - findings may not reflect latest developments');
    }

    return gaps;
  }

  private generateRecommendations(results: ResearchResult[], voting: VotingResult): string[] {
    const recommendations = new Set<string>();

    // Aggregate all recommendations
    for (const result of results) {
      result.findings.recommendations.forEach(rec => recommendations.add(rec));
    }

    // Add synthesis-level recommendations
    if (voting.consensus < 0.5) {
      recommendations.add('Consider additional research due to low consensus among sources');
    }

    if (results.length < 3) {
      recommendations.add('Expand search parameters for more comprehensive coverage');
    }

    const highConfidenceResults = results.filter(r => r.confidence > 0.8);
    if (highConfidenceResults.length > 0) {
      recommendations.add(`Focus on high-confidence findings from ${highConfidenceResults.length} sources`);
    }

    return Array.from(recommendations).slice(0, 8);
  }

  private async generateSummary(
    results: ResearchResult[],
    strategy: SynthesisStrategy,
    maxLength?: number,
  ): Promise<string> {
    const summaries = results.map(r => r.findings.summary);
    
    switch (strategy) {
      case SynthesisStrategy.EXTRACTIVE:
        return this.extractiveSummary(summaries, maxLength || 500);
      
      case SynthesisStrategy.ABSTRACTIVE:
        return this.abstractiveSummary(results, maxLength || 500);
      
      case SynthesisStrategy.HIERARCHICAL:
        return this.hierarchicalSummary(results, maxLength || 500);
      
      case SynthesisStrategy.COMPARATIVE:
        return this.comparativeSummary(results, maxLength || 500);
      
      case SynthesisStrategy.NARRATIVE:
      default:
        return this.narrativeSummary(results, maxLength || 500);
    }
  }

  private extractiveSummary(summaries: string[], maxLength: number): string {
    // Extract most important sentences
    const allSentences: string[] = [];
    
    for (const summary of summaries) {
      const sentences = summary.match(/[^.!?]+[.!?]+/g) || [];
      allSentences.push(...sentences);
    }

    // Simple scoring based on position and length
    const scored = allSentences.map((sentence, index) => ({
      sentence: sentence.trim(),
      score: (1 / (index + 1)) * (sentence.length / 100),
    }));

    scored.sort((a, b) => b.score - a.score);

    let result = '';
    for (const { sentence } of scored) {
      if (result.length + sentence.length <= maxLength) {
        result += sentence + ' ';
      } else {
        break;
      }
    }

    return result.trim();
  }

  private abstractiveSummary(results: ResearchResult[], maxLength: number): string {
    const topics = new Set<string>();
    const findings = new Set<string>();
    
    for (const result of results) {
      // Extract main topics
      result.findings.keyPoints.slice(0, 2).forEach(point => {
        topics.add(this.extractTopic(point));
      });
      
      // Extract key findings
      if (result.confidence > 0.7) {
        findings.add(result.findings.summary.split('.')[0]);
      }
    }

    const summary = [
      `Analysis of ${results.length} sources reveals insights on: ${Array.from(topics).join(', ')}.`,
      Array.from(findings).slice(0, 2).join(' '),
      `Confidence level: ${this.getConfidenceDescription(results)}.`,
    ].join(' ');

    return TextUtils.truncate(summary, maxLength);
  }

  private hierarchicalSummary(results: ResearchResult[], maxLength: number): string {
    // Group by agent type and summarize hierarchically
    const byType = new Map<string, ResearchResult[]>();
    
    for (const result of results) {
      const type = result.agentType;
      if (!byType.has(type)) {
        byType.set(type, []);
      }
      byType.get(type)!.push(result);
    }

    const sections: string[] = [];
    
    for (const [type, typeResults] of byType.entries()) {
      const topFinding = typeResults[0]?.findings.keyPoints[0];
      if (topFinding) {
        sections.push(`${type}: ${topFinding}`);
      }
    }

    return TextUtils.truncate(sections.join(' '), maxLength);
  }

  private comparativeSummary(results: ResearchResult[], maxLength: number): string {
    const perspectives: string[] = [];
    
    for (const result of results.slice(0, 3)) {
      perspectives.push(
        `${result.agentType} perspective (${(result.confidence * 100).toFixed(0)}% confidence): ` +
        `${result.findings.summary.split('.')[0]}.`
      );
    }

    return TextUtils.truncate(perspectives.join(' '), maxLength);
  }

  private narrativeSummary(results: ResearchResult[], maxLength: number): string {
    const bestResult = results.reduce((prev, curr) => 
      curr.confidence > prev.confidence ? curr : prev
    );

    const narrative = [
      `Based on analysis from ${results.length} expert agents,`,
      bestResult.findings.summary,
      `This conclusion is supported by ${bestResult.sources.length} sources`,
      `with ${(bestResult.confidence * 100).toFixed(0)}% confidence.`,
    ].join(' ');

    return TextUtils.truncate(narrative, maxLength);
  }

  private compileSources(results: ResearchResult[]): Array<{
    title: string;
    relevance: number;
    citations: number;
  }> {
    const sourceMap = new Map<string, any>();

    for (const result of results) {
      for (const source of result.sources) {
        const key = source.title;
        
        if (!sourceMap.has(key)) {
          sourceMap.set(key, {
            title: source.title,
            relevance: source.relevance,
            citations: source.citations || 0,
          });
        } else {
          const existing = sourceMap.get(key);
          existing.relevance = Math.max(existing.relevance, source.relevance);
          existing.citations = Math.max(existing.citations, source.citations || 0);
        }
      }
    }

    return Array.from(sourceMap.values())
      .sort((a, b) => b.relevance - a.relevance);
  }

  private calculateSynthesisConfidence(
    results: ResearchResult[],
    voting: VotingResult,
  ): number {
    const avgResultConfidence = results.reduce((sum, r) => sum + r.confidence, 0) / results.length;
    const votingConfidence = voting.metadata.averageConfidence;
    const consensusLevel = voting.consensus;
    
    return (avgResultConfidence * 0.4) + (votingConfidence * 0.3) + (consensusLevel * 0.3);
  }

  private normalizeInsight(insight: string): string {
    return insight.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private extractTopic(text: string): string {
    // Simple topic extraction - take first few significant words
    const words = text.split(' ')
      .filter(w => w.length > 3)
      .slice(0, 3);
    return words.join(' ');
  }

  private detectConflict(views: string[]): boolean {
    // Simple conflict detection based on contradictory terms
    const contradictoryTerms = [
      ['increase', 'decrease'],
      ['positive', 'negative'],
      ['beneficial', 'harmful'],
      ['supports', 'contradicts'],
      ['confirms', 'refutes'],
    ];

    for (const [term1, term2] of contradictoryTerms) {
      const hasTerm1 = views.some(v => v.toLowerCase().includes(term1));
      const hasTerm2 = views.some(v => v.toLowerCase().includes(term2));
      
      if (hasTerm1 && hasTerm2) {
        return true;
      }
    }

    return false;
  }

  private proposeResolution(views: Array<{ view: string; confidence: number }>): string {
    // Weight views by confidence
    const highConfidenceViews = views.filter(v => v.confidence > 0.7);
    
    if (highConfidenceViews.length > 0) {
      return `Based on confidence levels, the most reliable perspective is: "${highConfidenceViews[0].view}"`;
    }
    
    return 'Multiple perspectives exist. Further investigation recommended to resolve this conflict.';
  }

  private generateConflictRationale(views: Array<{ view: string; confidence: number }>): string {
    const confidences = views.map(v => v.confidence);
    const avgConfidence = confidences.reduce((a, b) => a + b, 0) / confidences.length;
    
    return `Conflict detected among ${views.length} sources with average confidence ${(avgConfidence * 100).toFixed(0)}%`;
  }

  private getConfidenceDescription(results: ResearchResult[]): string {
    const avgConfidence = results.reduce((sum, r) => sum + r.confidence, 0) / results.length;
    
    if (avgConfidence > 0.8) return 'high';
    if (avgConfidence > 0.6) return 'moderate';
    if (avgConfidence > 0.4) return 'low';
    return 'very low';
  }
}