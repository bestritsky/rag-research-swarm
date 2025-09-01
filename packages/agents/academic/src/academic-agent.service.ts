import { Injectable } from '@nestjs/common';
import * as axios from 'axios';
import {
  BaseAgent,
  AgentType,
  AgentCapabilities,
  ResearchQuery,
  ResearchSource,
  ResearchFindings,
  CacheService,
  MetricsService,
} from '@research-swarm/core';

@Injectable()
export class AcademicAgentService extends BaseAgent {
  private readonly apiEndpoints = {
    semanticScholar: 'https://api.semanticscholar.org/graph/v1/paper/search',
    crossref: 'https://api.crossref.org/works',
    arxiv: 'http://export.arxiv.org/api/query',
    pubmed: 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi',
  };

  constructor(
    private readonly cacheService: CacheService,
    private readonly metricsService: MetricsService,
  ) {
    const capabilities: AgentCapabilities = {
      maxConcurrentQueries: 10,
      specializations: [
        'peer-reviewed papers',
        'academic journals',
        'research articles',
        'dissertations',
        'conference papers',
        'preprints',
      ],
      supportedLanguages: ['en', 'es', 'fr', 'de', 'zh', 'ja'],
      dataSourceAccess: ['Semantic Scholar', 'CrossRef', 'arXiv', 'PubMed'],
      processingTimeMs: 15000,
      reliability: 0.95,
    };

    super(AgentType.ACADEMIC, 'Academic Research Agent', capabilities);
  }

  protected async searchSources(query: ResearchQuery): Promise<ResearchSource[]> {
    this.logger.log(`Academic agent searching for: ${query.query}`);
    
    const sources: ResearchSource[] = [];
    const searchPromises = [];

    // Search multiple academic databases in parallel
    searchPromises.push(this.searchSemanticScholar(query.query, query.keywords));
    searchPromises.push(this.searchArxiv(query.query));
    
    if (query.domains?.includes('MEDICAL' as any)) {
      searchPromises.push(this.searchPubMed(query.query));
    }

    const results = await Promise.allSettled(searchPromises);
    
    for (const result of results) {
      if (result.status === 'fulfilled' && result.value) {
        sources.push(...result.value);
      } else if (result.status === 'rejected') {
        this.logger.warn(`Academic search failed: ${result.reason}`);
      }
    }

    // Sort by relevance and credibility
    sources.sort((a, b) => {
      const scoreA = a.relevance * 0.5 + a.credibility * 0.5;
      const scoreB = b.relevance * 0.5 + b.credibility * 0.5;
      return scoreB - scoreA;
    });

    return sources.slice(0, 20); // Return top 20 sources
  }

  protected async analyzeFindings(
    query: ResearchQuery,
    sources: ResearchSource[],
  ): Promise<ResearchFindings> {
    const keyPoints: string[] = [];
    const evidence: string[] = [];
    const limitations: string[] = [];
    const recommendations: string[] = [];

    // Extract key information from sources
    for (const source of sources.slice(0, 10)) {
      // Key points from abstracts
      if (source.abstract) {
        const points = this.extractKeyPoints(source.abstract);
        keyPoints.push(...points);
      }

      // Evidence from highly cited papers
      if (source.citations && source.citations > 10) {
        evidence.push(
          `${source.title} (${source.citations} citations) supports this finding`,
        );
      }

      // Extract methodology limitations
      if (source.abstract?.toLowerCase().includes('limitation')) {
        limitations.push(`Study limitations noted in ${source.title}`);
      }
    }

    // Generate recommendations based on findings
    if (sources.length > 5) {
      recommendations.push('Multiple academic sources confirm this topic is well-researched');
      recommendations.push(`Review ${sources[0].title} for comprehensive coverage`);
      
      const recentSources = sources.filter(s => {
        if (s.date) {
          const year = new Date(s.date).getFullYear();
          return year >= new Date().getFullYear() - 2;
        }
        return false;
      });
      
      if (recentSources.length > 0) {
        recommendations.push(`${recentSources.length} recent papers provide current perspectives`);
      }
    }

    const summary = this.generateSummary(query.query, sources);
    const confidence = this.calculateFindingsConfidence(sources);

    return {
      summary,
      keyPoints: [...new Set(keyPoints)].slice(0, 10),
      evidence: [...new Set(evidence)].slice(0, 10),
      confidence,
      limitations: [...new Set(limitations)].slice(0, 5),
      recommendations: [...new Set(recommendations)].slice(0, 5),
    };
  }

  private async searchSemanticScholar(
    query: string,
    keywords?: string[],
  ): Promise<ResearchSource[]> {
    try {
      const searchQuery = keywords?.length ? keywords.join(' ') : query;
      const response = await axios.default.get(this.apiEndpoints.semanticScholar, {
        params: {
          query: searchQuery,
          limit: 10,
          fields: 'title,authors,year,abstract,citationCount,url,venue',
        },
      });

      if (!response.data?.data) {
        return [];
      }

      return response.data.data.map((paper: any) => ({
        type: 'academic_paper',
        url: paper.url || `https://www.semanticscholar.org/paper/${paper.paperId}`,
        title: paper.title,
        authors: paper.authors?.map((a: any) => a.name) || [],
        date: paper.year ? new Date(paper.year, 0, 1) : undefined,
        relevance: this.calculateRelevance(query, paper.title, paper.abstract),
        credibility: this.calculateCredibility(paper.citationCount, paper.venue),
        citations: paper.citationCount || 0,
        abstract: paper.abstract,
      }));
    } catch (error) {
      this.logger.error('Semantic Scholar search failed', error);
      return [];
    }
  }

  private async searchArxiv(query: string): Promise<ResearchSource[]> {
    try {
      const response = await axios.default.get(this.apiEndpoints.arxiv, {
        params: {
          search_query: `all:${query}`,
          start: 0,
          max_results: 10,
        },
      });

      // Parse XML response (simplified - in production use proper XML parser)
      const papers: ResearchSource[] = [];
      const entries = response.data.match(/<entry>[\s\S]*?<\/entry>/g) || [];

      for (const entry of entries) {
        const title = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.trim();
        const summary = entry.match(/<summary>([\s\S]*?)<\/summary>/)?.[1]?.trim();
        const published = entry.match(/<published>([\s\S]*?)<\/published>/)?.[1];
        const link = entry.match(/<id>([\s\S]*?)<\/id>/)?.[1];
        
        if (title) {
          papers.push({
            type: 'preprint',
            url: link || '',
            title,
            authors: [],
            date: published ? new Date(published) : undefined,
            relevance: this.calculateRelevance(query, title, summary),
            credibility: 0.7, // Preprints have lower initial credibility
            citations: 0,
            abstract: summary,
          });
        }
      }

      return papers;
    } catch (error) {
      this.logger.error('arXiv search failed', error);
      return [];
    }
  }

  private async searchPubMed(query: string): Promise<ResearchSource[]> {
    try {
      // Simplified PubMed search - in production, use proper API integration
      const searchResponse = await axios.default.get(this.apiEndpoints.pubmed, {
        params: {
          db: 'pubmed',
          term: query,
          retmax: 10,
          retmode: 'json',
        },
      });

      const ids = searchResponse.data?.esearchresult?.idlist || [];
      
      if (ids.length === 0) {
        return [];
      }

      // For simplicity, return basic structure
      // In production, fetch full details for each ID
      return ids.map((id: string, index: number) => ({
        type: 'medical_research',
        url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
        title: `PubMed Article ${id}`,
        authors: [],
        relevance: 0.8 - (index * 0.05),
        credibility: 0.9,
        citations: 0,
      }));
    } catch (error) {
      this.logger.error('PubMed search failed', error);
      return [];
    }
  }

  private calculateRelevance(query: string, title: string, abstract?: string): number {
    const queryWords = query.toLowerCase().split(/\s+/);
    const textToSearch = `${title} ${abstract || ''}`.toLowerCase();
    
    let matches = 0;
    for (const word of queryWords) {
      if (textToSearch.includes(word)) {
        matches++;
      }
    }

    const relevance = matches / queryWords.length;
    return Math.min(relevance * 1.5, 1.0); // Boost relevance but cap at 1.0
  }

  private calculateCredibility(citations: number, venue?: string): number {
    let credibility = 0.5;

    // Citation-based credibility
    if (citations > 100) credibility += 0.3;
    else if (citations > 50) credibility += 0.25;
    else if (citations > 10) credibility += 0.15;
    else if (citations > 0) credibility += 0.05;

    // Venue-based credibility
    const topVenues = ['Nature', 'Science', 'Cell', 'PNAS', 'IEEE', 'ACM'];
    if (venue && topVenues.some(v => venue.includes(v))) {
      credibility += 0.2;
    }

    return Math.min(credibility, 1.0);
  }

  private extractKeyPoints(abstract: string): string[] {
    const points: string[] = [];
    const sentences = abstract.match(/[^.!?]+[.!?]+/g) || [];
    
    // Extract sentences with key research indicators
    const keyIndicators = [
      'found that', 'results show', 'demonstrate', 'conclude',
      'significant', 'correlation', 'evidence', 'suggest',
    ];

    for (const sentence of sentences.slice(0, 5)) {
      if (keyIndicators.some(indicator => sentence.toLowerCase().includes(indicator))) {
        points.push(sentence.trim());
      }
    }

    return points;
  }

  private generateSummary(query: string, sources: ResearchSource[]): string {
    if (sources.length === 0) {
      return `No academic sources found for query: "${query}"`;
    }

    const topSource = sources[0];
    const totalCitations = sources.reduce((sum, s) => sum + (s.citations || 0), 0);
    const recentCount = sources.filter(s => {
      if (s.date) {
        return new Date(s.date).getFullYear() >= new Date().getFullYear() - 3;
      }
      return false;
    }).length;

    return `Found ${sources.length} academic sources on "${query}". ` +
           `The most relevant is "${topSource.title}" ${topSource.citations ? `with ${topSource.citations} citations` : ''}. ` +
           `Total citations across all sources: ${totalCitations}. ` +
           `${recentCount} sources published in the last 3 years provide current research perspectives.`;
  }

  private calculateFindingsConfidence(sources: ResearchSource[]): number {
    if (sources.length === 0) return 0;

    const avgCredibility = sources.reduce((sum, s) => sum + s.credibility, 0) / sources.length;
    const avgRelevance = sources.reduce((sum, s) => sum + s.relevance, 0) / sources.length;
    const sourceDiversity = Math.min(sources.length / 10, 1.0);

    return (avgCredibility * 0.4) + (avgRelevance * 0.4) + (sourceDiversity * 0.2);
  }
}