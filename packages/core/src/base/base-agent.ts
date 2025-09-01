import { Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import {
  IAgent,
  AgentType,
  AgentStatus,
  AgentCapabilities,
  AgentMetrics,
} from '../interfaces/agent.interface';
import {
  ResearchQuery,
  ResearchResult,
  ResearchFindings,
  ResearchSource,
} from '../interfaces/research.interface';

export abstract class BaseAgent implements IAgent {
  protected readonly logger: Logger;
  public readonly id: string;
  public readonly type: AgentType;
  public readonly name: string;
  public status: AgentStatus;
  public readonly capabilities: AgentCapabilities;
  public metrics: AgentMetrics;

  constructor(type: AgentType, name: string, capabilities: AgentCapabilities) {
    this.id = uuidv4();
    this.type = type;
    this.name = name;
    this.status = AgentStatus.IDLE;
    this.capabilities = capabilities;
    this.logger = new Logger(name);
    
    this.metrics = {
      totalQueries: 0,
      successfulQueries: 0,
      failedQueries: 0,
      averageProcessingTime: 0,
      lastQueryTime: new Date(),
      uptime: Date.now(),
      accuracy: 1.0,
    };
  }

  async processQuery(query: ResearchQuery): Promise<ResearchResult> {
    this.logger.log(`Processing query: ${query.id}`);
    this.status = AgentStatus.PROCESSING;
    const startTime = Date.now();

    try {
      this.metrics.totalQueries++;
      
      const sources = await this.searchSources(query);
      const findings = await this.analyzeFindings(query, sources);
      const confidence = this.calculateConfidence(findings, sources);
      
      const result: ResearchResult = {
        queryId: query.id,
        agentId: this.id,
        agentType: this.type,
        findings,
        sources,
        processingTime: Date.now() - startTime,
        timestamp: new Date(),
        confidence,
        metadata: {
          agentName: this.name,
          queryComplexity: query.complexity,
        },
      };

      this.updateMetrics(true, Date.now() - startTime);
      this.status = AgentStatus.COMPLETED;
      
      return result;
    } catch (error) {
      this.logger.error(`Error processing query ${query.id}:`, error);
      this.metrics.failedQueries++;
      this.status = AgentStatus.ERROR;
      
      throw error;
    }
  }

  protected abstract searchSources(query: ResearchQuery): Promise<ResearchSource[]>;
  
  protected abstract analyzeFindings(
    query: ResearchQuery,
    sources: ResearchSource[]
  ): Promise<ResearchFindings>;
  
  protected calculateConfidence(
    findings: ResearchFindings,
    sources: ResearchSource[]
  ): number {
    const sourceRelevance = sources.reduce((sum, s) => sum + s.relevance, 0) / sources.length;
    const sourceCredibility = sources.reduce((sum, s) => sum + s.credibility, 0) / sources.length;
    const findingsConfidence = findings.confidence;
    
    return (sourceRelevance * 0.3 + sourceCredibility * 0.4 + findingsConfidence * 0.3);
  }

  protected updateMetrics(success: boolean, processingTime: number): void {
    if (success) {
      this.metrics.successfulQueries++;
    } else {
      this.metrics.failedQueries++;
    }
    
    const totalTime = this.metrics.averageProcessingTime * (this.metrics.totalQueries - 1);
    this.metrics.averageProcessingTime = (totalTime + processingTime) / this.metrics.totalQueries;
    this.metrics.lastQueryTime = new Date();
    
    if (this.metrics.totalQueries > 0) {
      this.metrics.accuracy = this.metrics.successfulQueries / this.metrics.totalQueries;
    }
  }

  getStatus(): AgentStatus {
    return this.status;
  }

  getMetrics(): AgentMetrics {
    return { ...this.metrics };
  }

  reset(): void {
    this.status = AgentStatus.IDLE;
    this.metrics = {
      totalQueries: 0,
      successfulQueries: 0,
      failedQueries: 0,
      averageProcessingTime: 0,
      lastQueryTime: new Date(),
      uptime: Date.now(),
      accuracy: 1.0,
    };
    this.logger.log('Agent reset completed');
  }

  async healthCheck(): Promise<boolean> {
    try {
      const isHealthy = this.status !== AgentStatus.ERROR;
      const hasCapacity = this.metrics.totalQueries < 10000;
      const isResponsive = Date.now() - this.metrics.lastQueryTime.getTime() < 3600000;
      
      return isHealthy && hasCapacity && isResponsive;
    } catch (error) {
      this.logger.error('Health check failed:', error);
      return false;
    }
  }
}