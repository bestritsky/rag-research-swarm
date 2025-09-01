import { Injectable } from '@nestjs/common';
import { Octokit } from '@octokit/rest';
import * as axios from 'axios';
import * as cheerio from 'cheerio';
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
export class OpenSourceAgentService extends BaseAgent {
  private octokit: Octokit;
  private readonly stackOverflowAPI = 'https://api.stackexchange.com/2.3';

  constructor(
    private readonly cacheService: CacheService,
    private readonly metricsService: MetricsService,
  ) {
    const capabilities: AgentCapabilities = {
      maxConcurrentQueries: 15,
      specializations: [
        'GitHub repositories',
        'open source projects',
        'code examples',
        'documentation',
        'Stack Overflow',
        'developer forums',
        'package registries',
      ],
      supportedLanguages: ['en'],
      dataSourceAccess: ['GitHub', 'Stack Overflow', 'npm', 'PyPI', 'Maven'],
      processingTimeMs: 10000,
      reliability: 0.9,
    };

    super(AgentType.OPEN_SOURCE, 'Open Source Research Agent', capabilities);

    // Initialize GitHub client
    this.octokit = new Octokit({
      auth: process.env.GITHUB_TOKEN,
    });
  }

  protected async searchSources(query: ResearchQuery): Promise<ResearchSource[]> {
    this.logger.log(`Open Source agent searching for: ${query.query}`);
    
    const sources: ResearchSource[] = [];
    const searchPromises = [];

    // Search multiple open source platforms in parallel
    searchPromises.push(this.searchGitHub(query.query, query.keywords));
    searchPromises.push(this.searchStackOverflow(query.query));
    
    // Add package repository searches for technical queries
    if (query.domains?.includes('TECHNICAL' as any)) {
      searchPromises.push(this.searchNpm(query.query));
      searchPromises.push(this.searchPyPI(query.query));
    }

    const results = await Promise.allSettled(searchPromises);
    
    for (const result of results) {
      if (result.status === 'fulfilled' && result.value) {
        sources.push(...result.value);
      } else if (result.status === 'rejected') {
        this.logger.warn(`Open source search failed: ${result.reason}`);
      }
    }

    // Sort by relevance and credibility
    sources.sort((a, b) => {
      const scoreA = a.relevance * 0.6 + a.credibility * 0.4;
      const scoreB = b.relevance * 0.6 + b.credibility * 0.4;
      return scoreB - scoreA;
    });

    return sources.slice(0, 25);
  }

  protected async analyzeFindings(
    query: ResearchQuery,
    sources: ResearchSource[],
  ): Promise<ResearchFindings> {
    const keyPoints: string[] = [];
    const evidence: string[] = [];
    const limitations: string[] = [];
    const recommendations: string[] = [];

    // Analyze GitHub repositories
    const githubSources = sources.filter(s => s.type === 'github_repo');
    if (githubSources.length > 0) {
      keyPoints.push(`Found ${githubSources.length} relevant GitHub repositories`);
      
      const popularRepo = githubSources.reduce((prev, curr) => 
        (curr.citations || 0) > (prev.citations || 0) ? curr : prev
      );
      
      if (popularRepo.citations && popularRepo.citations > 100) {
        evidence.push(`${popularRepo.title} is widely adopted with ${popularRepo.citations} stars`);
        recommendations.push(`Consider ${popularRepo.title} as a reference implementation`);
      }
    }

    // Analyze Stack Overflow answers
    const soSources = sources.filter(s => s.type === 'stackoverflow');
    if (soSources.length > 0) {
      keyPoints.push(`${soSources.length} Stack Overflow discussions address this topic`);
      
      const highScoreAnswers = soSources.filter(s => (s.citations || 0) > 10);
      if (highScoreAnswers.length > 0) {
        evidence.push(`${highScoreAnswers.length} highly voted solutions available on Stack Overflow`);
      }
    }

    // Analyze package repositories
    const packageSources = sources.filter(s => s.type === 'package');
    if (packageSources.length > 0) {
      keyPoints.push(`${packageSources.length} packages/libraries available for this use case`);
      
      const wellMaintained = packageSources.filter(s => {
        if (s.date) {
          const daysSinceUpdate = (Date.now() - s.date.getTime()) / (1000 * 60 * 60 * 24);
          return daysSinceUpdate < 180; // Updated within 6 months
        }
        return false;
      });
      
      if (wellMaintained.length > 0) {
        evidence.push(`${wellMaintained.length} actively maintained packages available`);
      } else {
        limitations.push('Some packages may be outdated or unmaintained');
      }
    }

    // Generate recommendations
    if (githubSources.length > 0 && soSources.length > 0) {
      recommendations.push('Strong community support with code examples and discussions');
    }
    
    if (sources.length < 5) {
      limitations.push('Limited open source resources found for this specific query');
      recommendations.push('Consider broadening search terms or checking proprietary sources');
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

  private async searchGitHub(query: string, keywords?: string[]): Promise<ResearchSource[]> {
    try {
      const searchQuery = keywords?.length ? keywords.join(' ') : query;
      
      // Search repositories
      const repoResponse = await this.octokit.search.repos({
        q: searchQuery,
        sort: 'stars',
        order: 'desc',
        per_page: 10,
      });

      const sources: ResearchSource[] = repoResponse.data.items.map(repo => ({
        type: 'github_repo',
        url: repo.html_url,
        title: repo.full_name,
        authors: [repo.owner.login],
        date: new Date(repo.updated_at),
        relevance: this.calculateRelevance(query, repo.name, repo.description || ''),
        credibility: this.calculateGitHubCredibility(repo.stargazers_count, repo.forks_count),
        citations: repo.stargazers_count,
        abstract: repo.description || 'No description available',
      }));

      // Also search code if we have specific keywords
      if (keywords && keywords.length > 0) {
        try {
          const codeResponse = await this.octokit.search.code({
            q: `${keywords[0]} in:file`,
            per_page: 5,
          });

          for (const item of codeResponse.data.items.slice(0, 3)) {
            sources.push({
              type: 'github_code',
              url: item.html_url,
              title: `Code: ${item.path} in ${item.repository.full_name}`,
              authors: [item.repository.owner.login],
              date: new Date(),
              relevance: 0.7,
              credibility: 0.6,
              citations: item.repository.stargazers_count,
              abstract: `Code example from ${item.repository.full_name}`,
            });
          }
        } catch (error) {
          this.logger.warn('GitHub code search failed', error);
        }
      }

      return sources;
    } catch (error) {
      this.logger.error('GitHub search failed', error);
      return [];
    }
  }

  private async searchStackOverflow(query: string): Promise<ResearchSource[]> {
    try {
      const response = await axios.default.get(`${this.stackOverflowAPI}/search/advanced`, {
        params: {
          order: 'desc',
          sort: 'relevance',
          q: query,
          site: 'stackoverflow',
          filter: 'withbody',
          pagesize: 10,
        },
      });

      if (!response.data?.items) {
        return [];
      }

      return response.data.items.map((item: any) => ({
        type: 'stackoverflow',
        url: item.link,
        title: item.title,
        authors: [item.owner?.display_name || 'Anonymous'],
        date: new Date(item.creation_date * 1000),
        relevance: this.calculateRelevance(query, item.title, item.body || ''),
        credibility: this.calculateSOCredibility(item.score, item.answer_count, item.is_answered),
        citations: item.score,
        abstract: this.extractSOSummary(item.body),
      }));
    } catch (error) {
      this.logger.error('Stack Overflow search failed', error);
      return [];
    }
  }

  private async searchNpm(query: string): Promise<ResearchSource[]> {
    try {
      const response = await axios.default.get('https://registry.npmjs.org/-/v1/search', {
        params: {
          text: query,
          size: 10,
        },
      });

      if (!response.data?.objects) {
        return [];
      }

      return response.data.objects.map((obj: any) => ({
        type: 'package',
        url: `https://www.npmjs.com/package/${obj.package.name}`,
        title: `npm: ${obj.package.name}`,
        authors: [obj.package.publisher?.username || 'Unknown'],
        date: new Date(obj.package.date),
        relevance: obj.score.detail.quality,
        credibility: obj.score.detail.popularity,
        citations: Math.round(obj.score.detail.popularity * 100),
        abstract: obj.package.description || 'No description available',
      }));
    } catch (error) {
      this.logger.error('npm search failed', error);
      return [];
    }
  }

  private async searchPyPI(query: string): Promise<ResearchSource[]> {
    try {
      // PyPI doesn't have a direct search API, so we use a workaround
      const response = await axios.default.get(`https://pypi.org/search/`, {
        params: { q: query },
      });

      const $ = cheerio.load(response.data);
      const sources: ResearchSource[] = [];

      $('.package-snippet').slice(0, 10).each((i, elem) => {
        const $elem = $(elem);
        const name = $elem.find('.package-snippet__name').text().trim();
        const description = $elem.find('.package-snippet__description').text().trim();
        const version = $elem.find('.package-snippet__version').text().trim();

        if (name) {
          sources.push({
            type: 'package',
            url: `https://pypi.org/project/${name}/`,
            title: `PyPI: ${name}`,
            authors: [],
            date: new Date(),
            relevance: this.calculateRelevance(query, name, description),
            credibility: 0.7,
            citations: 0,
            abstract: description || 'No description available',
          });
        }
      });

      return sources;
    } catch (error) {
      this.logger.error('PyPI search failed', error);
      return [];
    }
  }

  private calculateRelevance(query: string, title: string, description: string): number {
    const queryWords = query.toLowerCase().split(/\s+/);
    const searchText = `${title} ${description}`.toLowerCase();
    
    let matches = 0;
    for (const word of queryWords) {
      if (searchText.includes(word)) {
        matches++;
      }
    }

    return Math.min((matches / queryWords.length) * 1.2, 1.0);
  }

  private calculateGitHubCredibility(stars: number, forks: number): number {
    let credibility = 0.3;

    // Stars-based credibility
    if (stars > 10000) credibility += 0.4;
    else if (stars > 1000) credibility += 0.3;
    else if (stars > 100) credibility += 0.2;
    else if (stars > 10) credibility += 0.1;

    // Forks-based credibility
    if (forks > 1000) credibility += 0.3;
    else if (forks > 100) credibility += 0.2;
    else if (forks > 10) credibility += 0.1;

    return Math.min(credibility, 1.0);
  }

  private calculateSOCredibility(score: number, answers: number, isAnswered: boolean): number {
    let credibility = 0.3;

    if (score > 100) credibility += 0.3;
    else if (score > 50) credibility += 0.25;
    else if (score > 10) credibility += 0.15;
    else if (score > 0) credibility += 0.05;

    if (answers > 5) credibility += 0.2;
    else if (answers > 0) credibility += 0.1;

    if (isAnswered) credibility += 0.2;

    return Math.min(credibility, 1.0);
  }

  private extractSOSummary(body: string): string {
    // Remove HTML tags and get first 200 characters
    const text = body.replace(/<[^>]*>/g, '').trim();
    return text.length > 200 ? text.substring(0, 197) + '...' : text;
  }

  private generateSummary(query: string, sources: ResearchSource[]): string {
    if (sources.length === 0) {
      return `No open source resources found for query: "${query}"`;
    }

    const githubCount = sources.filter(s => s.type === 'github_repo').length;
    const soCount = sources.filter(s => s.type === 'stackoverflow').length;
    const packageCount = sources.filter(s => s.type === 'package').length;

    const parts = [`Found ${sources.length} open source resources for "${query}".`];
    
    if (githubCount > 0) {
      parts.push(`${githubCount} GitHub repositories provide implementations.`);
    }
    
    if (soCount > 0) {
      parts.push(`${soCount} Stack Overflow discussions offer solutions.`);
    }
    
    if (packageCount > 0) {
      parts.push(`${packageCount} packages available in registries.`);
    }

    const topSource = sources[0];
    if (topSource.citations && topSource.citations > 10) {
      parts.push(`Most popular: "${topSource.title}" with ${topSource.citations} community endorsements.`);
    }

    return parts.join(' ');
  }

  private calculateFindingsConfidence(sources: ResearchSource[]): number {
    if (sources.length === 0) return 0;

    const avgCredibility = sources.reduce((sum, s) => sum + s.credibility, 0) / sources.length;
    const avgRelevance = sources.reduce((sum, s) => sum + s.relevance, 0) / sources.length;
    const diversity = new Set(sources.map(s => s.type)).size / 4; // We have 4 source types

    return (avgCredibility * 0.35) + (avgRelevance * 0.35) + (diversity * 0.3);
  }
}