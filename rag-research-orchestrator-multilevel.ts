#!/usr/bin/env ts-node

import 'reflect-metadata';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import * as WebSocket from 'ws';
import * as http from 'http';

/**
 * Multi-Level RAG Research Orchestrator
 * Supports configurable phases of searching with deep-dive capabilities
 */

// Agent Types for RAG Research
export enum RagAgentType {
  ACADEMIC = 'academic',
  TECHNICAL = 'technical',
  NEWS = 'news',
  PATENT = 'patent',
  COMMUNITY = 'community',
  ENTERPRISE = 'enterprise',
  OPENSOURCE = 'opensource',
  RESEARCH = 'research',
  STARTUP = 'startup',
  BENCHMARK = 'benchmark'
}

// Agent Status
export enum AgentStatus {
  IDLE = 'idle',
  INITIALIZING = 'initializing',
  SEARCHING = 'searching',
  ANALYZING = 'analyzing',
  VOTING = 'voting',
  DEEP_DIVING = 'deep_diving',
  COMPLETED = 'completed',
  FAILED = 'failed'
}

// Research Result Interface
export interface RagResearchResult {
  agentId: string;
  agentType: RagAgentType;
  source: string;
  title: string;
  description: string;
  relevance: number;
  confidence: number;
  url?: string;
  metadata?: any;
  timestamp: Date;
  phase: number;
  parentQuery?: string;
}

// Agent State Interface
export interface AgentState {
  id: string;
  type: RagAgentType;
  status: AgentStatus;
  progress: number;
  resultsFound: number;
  currentTask: string;
  currentPhase: number;
  startTime: Date;
  endTime?: Date;
  errors: string[];
}

// Orchestration Configuration
export interface OrchestrationConfig {
  phases: number;  // Number of search phases (default: 1)
  topResultsPerPhase: number;  // Top results to deep-dive in next phase (default: 10)
  searchesPerResult: number;  // Searches per result in deep-dive (default: 10)
  parallelLimit: number;  // Max parallel operations
  timeout: number;  // Timeout per phase in ms
}

// Orchestration Event Interface
export interface OrchestrationEvent {
  type: 'agent_update' | 'result_found' | 'voting_started' | 'consensus_reached' | 
        'phase_started' | 'phase_completed' | 'deep_dive_started' | 'error';
  agentId?: string;
  phase?: number;
  data: any;
  timestamp: Date;
}

/**
 * Base RAG Research Agent with Multi-Level Support
 */
export abstract class RagResearchAgent extends EventEmitter {
  public id: string;
  public type: RagAgentType;
  public status: AgentStatus = AgentStatus.IDLE;
  public progress: number = 0;
  public results: RagResearchResult[] = [];
  public currentTask: string = '';
  public currentPhase: number = 1;
  public startTime?: Date;
  public endTime?: Date;
  public errors: string[] = [];

  constructor(type: RagAgentType) {
    super();
    this.id = `${type}-${uuidv4().substring(0, 8)}`;
    this.type = type;
  }

  abstract searchSources(query: string, phase: number): Promise<any[]>;
  abstract analyzeResults(sources: any[], phase: number): Promise<RagResearchResult[]>;
  abstract voteOnResults(allResults: RagResearchResult[]): Promise<Map<string, number>>;
  abstract deepDiveSearch(parentResult: RagResearchResult): Promise<RagResearchResult[]>;

  /**
   * Execute initial search (Phase 1)
   */
  async execute(query: string, phase: number = 1): Promise<RagResearchResult[]> {
    try {
      this.currentPhase = phase;
      this.startTime = new Date();
      this.status = AgentStatus.INITIALIZING;
      this.emit('status_change', this.getState());
      
      await this.delay(300 + Math.random() * 300);
      
      // Search phase
      this.status = AgentStatus.SEARCHING;
      this.currentTask = `Phase ${phase}: Searching for ${query}`;
      this.progress = 20;
      this.emit('status_change', this.getState());
      
      const sources = await this.searchSources(query, phase);
      
      // Analyze phase
      this.status = AgentStatus.ANALYZING;
      this.currentTask = `Phase ${phase}: Analyzing ${sources.length} sources`;
      this.progress = 60;
      this.emit('status_change', this.getState());
      
      this.results = await this.analyzeResults(sources, phase);
      
      // Complete
      this.status = AgentStatus.COMPLETED;
      this.progress = 100;
      this.endTime = new Date();
      this.emit('status_change', this.getState());
      
      return this.results;
    } catch (error: any) {
      this.status = AgentStatus.FAILED;
      this.errors.push(error.message);
      this.emit('error', error);
      throw error;
    }
  }

  /**
   * Execute deep-dive search on a specific result
   */
  async executeDeepDive(parentResult: RagResearchResult, phase: number): Promise<RagResearchResult[]> {
    try {
      this.currentPhase = phase;
      this.status = AgentStatus.DEEP_DIVING;
      this.currentTask = `Phase ${phase}: Deep-diving into "${parentResult.title}"`;
      this.progress = 0;
      this.emit('status_change', this.getState());
      
      const deepResults = await this.deepDiveSearch(parentResult);
      
      // Mark results with phase and parent
      deepResults.forEach(result => {
        result.phase = phase;
        result.parentQuery = parentResult.title;
      });
      
      this.results.push(...deepResults);
      this.progress = 100;
      this.emit('status_change', this.getState());
      
      return deepResults;
    } catch (error: any) {
      this.errors.push(`Deep-dive failed: ${error.message}`);
      return [];
    }
  }

  getState(): AgentState {
    return {
      id: this.id,
      type: this.type,
      status: this.status,
      progress: this.progress,
      resultsFound: this.results.length,
      currentTask: this.currentTask,
      currentPhase: this.currentPhase,
      startTime: this.startTime || new Date(),
      endTime: this.endTime,
      errors: this.errors
    };
  }

  protected delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  protected generateMockResult(title: string, source: string, phase: number = 1): RagResearchResult {
    return {
      agentId: this.id,
      agentType: this.type,
      source,
      title,
      description: `Phase ${phase} discovery: ${title} from ${source}`,
      relevance: 0.7 + Math.random() * 0.3,
      confidence: 0.6 + Math.random() * 0.4,
      url: `https://example.com/${this.type}/phase${phase}/${uuidv4()}`,
      timestamp: new Date(),
      phase,
      metadata: {
        citations: Math.floor(Math.random() * 100),
        year: 2024,
        depth: phase
      }
    };
  }
}

/**
 * Academic RAG Agent with Deep-Dive Support
 */
class AcademicRagAgent extends RagResearchAgent {
  constructor() {
    super(RagAgentType.ACADEMIC);
  }

  async searchSources(query: string, phase: number): Promise<any[]> {
    await this.delay(800 + Math.random() * 1200);
    
    if (phase === 1) {
      return [
        'ArXiv: RAG with Hierarchical Indexing',
        'ACL 2024: Multi-Modal RAG Systems',
        'NeurIPS: Efficient RAG for Long Documents',
        'ICLR: Self-Correcting RAG Pipelines',
        'EMNLP: Cross-Lingual RAG Applications'
      ];
    } else {
      // Deep-dive sources for subsequent phases
      return [
        `Deep Analysis: ${query} - Implementation Details`,
        `Deep Analysis: ${query} - Mathematical Foundation`,
        `Deep Analysis: ${query} - Experimental Results`
      ];
    }
  }

  async analyzeResults(sources: any[], phase: number): Promise<RagResearchResult[]> {
    const results: RagResearchResult[] = [];
    for (const source of sources) {
      await this.delay(150 + Math.random() * 200);
      this.progress = 60 + (results.length / sources.length) * 30;
      this.emit('status_change', this.getState());
      
      results.push(this.generateMockResult(source, 'Academic Paper', phase));
      this.emit('result_found', results[results.length - 1]);
    }
    return results;
  }

  async deepDiveSearch(parentResult: RagResearchResult): Promise<RagResearchResult[]> {
    await this.delay(500 + Math.random() * 500);
    
    const deepSources = [
      `${parentResult.title} - Detailed Algorithm Analysis`,
      `${parentResult.title} - Performance Benchmarks`,
      `${parentResult.title} - Related Work Comparison`
    ];
    
    const results: RagResearchResult[] = [];
    for (const source of deepSources) {
      results.push(this.generateMockResult(source, 'Deep Academic Analysis', parentResult.phase + 1));
    }
    
    return results;
  }

  async voteOnResults(allResults: RagResearchResult[]): Promise<Map<string, number>> {
    const votes = new Map<string, number>();
    for (const result of allResults) {
      // Academic agent prefers papers with high citations and deeper analysis
      const depthBonus = result.phase > 1 ? 1.1 * result.phase : 1.0;
      const score = result.relevance * depthBonus * (result.metadata?.citations ? 1.2 : 1.0);
      votes.set(result.title, score);
    }
    return votes;
  }
}

/**
 * Technical RAG Agent with Deep-Dive Support
 */
class TechnicalRagAgent extends RagResearchAgent {
  constructor() {
    super(RagAgentType.TECHNICAL);
  }

  async searchSources(query: string, phase: number): Promise<any[]> {
    await this.delay(600 + Math.random() * 1000);
    
    if (phase === 1) {
      return [
        'LangChain: Advanced RAG Strategies',
        'LlamaIndex: Tree-Based RAG',
        'Haystack: Production RAG Pipeline',
        'ChromaDB: Vector RAG Optimization',
        'Pinecone: Serverless RAG Architecture'
      ];
    } else {
      return [
        `${query} - Code Implementation`,
        `${query} - Performance Optimization`,
        `${query} - Integration Guide`,
        `${query} - Best Practices`
      ];
    }
  }

  async analyzeResults(sources: any[], phase: number): Promise<RagResearchResult[]> {
    const results: RagResearchResult[] = [];
    for (const source of sources) {
      await this.delay(100 + Math.random() * 150);
      this.progress = 60 + (results.length / sources.length) * 30;
      this.emit('status_change', this.getState());
      
      results.push(this.generateMockResult(source, 'Technical Implementation', phase));
      this.emit('result_found', results[results.length - 1]);
    }
    return results;
  }

  async deepDiveSearch(parentResult: RagResearchResult): Promise<RagResearchResult[]> {
    await this.delay(400 + Math.random() * 400);
    
    const deepSources = [
      `${parentResult.title} - Source Code Analysis`,
      `${parentResult.title} - API Documentation`,
      `${parentResult.title} - Performance Metrics`,
      `${parentResult.title} - Community Feedback`
    ];
    
    const results: RagResearchResult[] = [];
    for (const source of deepSources) {
      results.push(this.generateMockResult(source, 'Deep Technical Dive', parentResult.phase + 1));
    }
    
    return results;
  }

  async voteOnResults(allResults: RagResearchResult[]): Promise<Map<string, number>> {
    const votes = new Map<string, number>();
    for (const result of allResults) {
      const depthBonus = result.phase > 1 ? 1.15 * result.phase : 1.0;
      const score = result.confidence * depthBonus * (result.source.includes('Implementation') ? 1.3 : 1.0);
      votes.set(result.title, score);
    }
    return votes;
  }
}

// Simplified additional agents for brevity
class NewsRagAgent extends RagResearchAgent {
  constructor() { super(RagAgentType.NEWS); }
  
  async searchSources(query: string, phase: number): Promise<any[]> {
    await this.delay(500 + Math.random() * 800);
    if (phase === 1) {
      return ['OpenAI RAG 2.0', 'Google Gemini RAG', 'Microsoft RAG Scale', 'Anthropic Constitutional RAG'];
    }
    return [`${query} - Latest Updates`, `${query} - Industry Impact`];
  }
  
  async analyzeResults(sources: any[], phase: number): Promise<RagResearchResult[]> {
    return sources.map(s => this.generateMockResult(s, 'News', phase));
  }
  
  async deepDiveSearch(parentResult: RagResearchResult): Promise<RagResearchResult[]> {
    await this.delay(300 + Math.random() * 300);
    return [
      this.generateMockResult(`${parentResult.title} - Full Analysis`, 'Deep News', parentResult.phase + 1),
      this.generateMockResult(`${parentResult.title} - Expert Opinions`, 'Deep News', parentResult.phase + 1)
    ];
  }
  
  async voteOnResults(allResults: RagResearchResult[]): Promise<Map<string, number>> {
    const votes = new Map<string, number>();
    allResults.forEach(r => votes.set(r.title, r.relevance * (r.phase > 1 ? 1.1 : 1.0)));
    return votes;
  }
}

// Additional simplified agents
class PatentRagAgent extends RagResearchAgent {
  constructor() { super(RagAgentType.PATENT); }
  async searchSources(query: string, phase: number): Promise<any[]> {
    await this.delay(1000 + Math.random() * 1000);
    return phase === 1 ? ['US Patent: Hybrid RAG', 'EU Patent: Multilingual RAG'] : 
           [`${query} - Patent Claims`, `${query} - Prior Art`];
  }
  async analyzeResults(sources: any[], phase: number): Promise<RagResearchResult[]> {
    return sources.map(s => this.generateMockResult(s, 'Patent', phase));
  }
  async deepDiveSearch(parentResult: RagResearchResult): Promise<RagResearchResult[]> {
    await this.delay(500);
    return [this.generateMockResult(`${parentResult.title} - Legal Analysis`, 'Patent Deep', parentResult.phase + 1)];
  }
  async voteOnResults(allResults: RagResearchResult[]): Promise<Map<string, number>> {
    const votes = new Map<string, number>();
    allResults.forEach(r => votes.set(r.title, r.relevance * 0.9));
    return votes;
  }
}

class CommunityRagAgent extends RagResearchAgent {
  constructor() { super(RagAgentType.COMMUNITY); }
  async searchSources(query: string, phase: number): Promise<any[]> {
    await this.delay(600 + Math.random() * 600);
    return phase === 1 ? ['Reddit RAG Tips', 'HackerNews RAG', 'Discord RAG'] :
           [`${query} - Community Discussion`, `${query} - User Experience`];
  }
  async analyzeResults(sources: any[], phase: number): Promise<RagResearchResult[]> {
    return sources.map(s => this.generateMockResult(s, 'Community', phase));
  }
  async deepDiveSearch(parentResult: RagResearchResult): Promise<RagResearchResult[]> {
    await this.delay(400);
    return [
      this.generateMockResult(`${parentResult.title} - Top Comments`, 'Community Deep', parentResult.phase + 1),
      this.generateMockResult(`${parentResult.title} - User Solutions`, 'Community Deep', parentResult.phase + 1)
    ];
  }
  async voteOnResults(allResults: RagResearchResult[]): Promise<Map<string, number>> {
    const votes = new Map<string, number>();
    allResults.forEach(r => votes.set(r.title, r.confidence * (r.phase > 1 ? 1.05 : 1.0)));
    return votes;
  }
}

class EnterpriseRagAgent extends RagResearchAgent {
  constructor() { super(RagAgentType.ENTERPRISE); }
  async searchSources(query: string, phase: number): Promise<any[]> {
    await this.delay(800 + Math.random() * 800);
    return phase === 1 ? ['Salesforce RAG', 'Oracle RAG', 'SAP RAG'] :
           [`${query} - Enterprise Features`, `${query} - ROI Analysis`];
  }
  async analyzeResults(sources: any[], phase: number): Promise<RagResearchResult[]> {
    return sources.map(s => this.generateMockResult(s, 'Enterprise', phase));
  }
  async deepDiveSearch(parentResult: RagResearchResult): Promise<RagResearchResult[]> {
    await this.delay(600);
    return [this.generateMockResult(`${parentResult.title} - Case Study`, 'Enterprise Deep', parentResult.phase + 1)];
  }
  async voteOnResults(allResults: RagResearchResult[]): Promise<Map<string, number>> {
    const votes = new Map<string, number>();
    allResults.forEach(r => votes.set(r.title, r.relevance * 0.85));
    return votes;
  }
}

class OpenSourceRagAgent extends RagResearchAgent {
  constructor() { super(RagAgentType.OPENSOURCE); }
  async searchSources(query: string, phase: number): Promise<any[]> {
    await this.delay(700 + Math.random() * 700);
    return phase === 1 ? ['Weaviate', 'Qdrant', 'Milvus', 'FAISS'] :
           [`${query} - Contributors`, `${query} - Forks Analysis`];
  }
  async analyzeResults(sources: any[], phase: number): Promise<RagResearchResult[]> {
    return sources.map(s => this.generateMockResult(s, 'Open Source', phase));
  }
  async deepDiveSearch(parentResult: RagResearchResult): Promise<RagResearchResult[]> {
    await this.delay(500);
    return [
      this.generateMockResult(`${parentResult.title} - Code Quality`, 'OSS Deep', parentResult.phase + 1),
      this.generateMockResult(`${parentResult.title} - Community Activity`, 'OSS Deep', parentResult.phase + 1)
    ];
  }
  async voteOnResults(allResults: RagResearchResult[]): Promise<Map<string, number>> {
    const votes = new Map<string, number>();
    allResults.forEach(r => votes.set(r.title, r.confidence * (r.phase > 1 ? 1.2 : 1.0)));
    return votes;
  }
}

class ResearchLabRagAgent extends RagResearchAgent {
  constructor() { super(RagAgentType.RESEARCH); }
  async searchSources(query: string, phase: number): Promise<any[]> {
    await this.delay(900 + Math.random() * 900);
    return phase === 1 ? ['MIT CSAIL RAG', 'Stanford AI RAG', 'DeepMind RAG'] :
           [`${query} - Research Papers`, `${query} - Lab Results`];
  }
  async analyzeResults(sources: any[], phase: number): Promise<RagResearchResult[]> {
    return sources.map(s => this.generateMockResult(s, 'Research Lab', phase));
  }
  async deepDiveSearch(parentResult: RagResearchResult): Promise<RagResearchResult[]> {
    await this.delay(700);
    return [this.generateMockResult(`${parentResult.title} - Methodology`, 'Lab Deep', parentResult.phase + 1)];
  }
  async voteOnResults(allResults: RagResearchResult[]): Promise<Map<string, number>> {
    const votes = new Map<string, number>();
    allResults.forEach(r => votes.set(r.title, r.relevance * 1.1));
    return votes;
  }
}

class StartupRagAgent extends RagResearchAgent {
  constructor() { super(RagAgentType.STARTUP); }
  async searchSources(query: string, phase: number): Promise<any[]> {
    await this.delay(600 + Math.random() * 600);
    return phase === 1 ? ['Perplexity RAG', 'Cohere RAG', 'Anthropic RAG'] :
           [`${query} - Innovation Analysis`, `${query} - Market Position`];
  }
  async analyzeResults(sources: any[], phase: number): Promise<RagResearchResult[]> {
    return sources.map(s => this.generateMockResult(s, 'Startup', phase));
  }
  async deepDiveSearch(parentResult: RagResearchResult): Promise<RagResearchResult[]> {
    await this.delay(400);
    return [
      this.generateMockResult(`${parentResult.title} - Funding Analysis`, 'Startup Deep', parentResult.phase + 1),
      this.generateMockResult(`${parentResult.title} - Growth Metrics`, 'Startup Deep', parentResult.phase + 1)
    ];
  }
  async voteOnResults(allResults: RagResearchResult[]): Promise<Map<string, number>> {
    const votes = new Map<string, number>();
    allResults.forEach(r => votes.set(r.title, r.confidence * 0.88));
    return votes;
  }
}

class BenchmarkRagAgent extends RagResearchAgent {
  constructor() { super(RagAgentType.BENCHMARK); }
  async searchSources(query: string, phase: number): Promise<any[]> {
    await this.delay(800 + Math.random() * 800);
    return phase === 1 ? ['BEIR Benchmarks', 'MS MARCO', 'MTEB'] :
           [`${query} - Detailed Metrics`, `${query} - Comparison Study`];
  }
  async analyzeResults(sources: any[], phase: number): Promise<RagResearchResult[]> {
    return sources.map(s => this.generateMockResult(s, 'Benchmark', phase));
  }
  async deepDiveSearch(parentResult: RagResearchResult): Promise<RagResearchResult[]> {
    await this.delay(600);
    return [this.generateMockResult(`${parentResult.title} - Statistical Analysis`, 'Benchmark Deep', parentResult.phase + 1)];
  }
  async voteOnResults(allResults: RagResearchResult[]): Promise<Map<string, number>> {
    const votes = new Map<string, number>();
    allResults.forEach(r => votes.set(r.title, r.relevance * 0.92));
    return votes;
  }
}

/**
 * Multi-Level RAG Research Orchestrator
 */
export class MultiLevelRagOrchestrator extends EventEmitter {
  private agents: RagResearchAgent[] = [];
  private config: OrchestrationConfig;
  private phaseResults: Map<number, RagResearchResult[]> = new Map();
  private phaseConsensus: Map<number, Map<string, number>> = new Map();
  private wsServer?: WebSocket.Server;
  private httpServer?: http.Server;
  private clients: Set<WebSocket> = new Set();
  private orchestrationId: string;
  private startTime?: Date;
  private endTime?: Date;

  constructor(config?: Partial<OrchestrationConfig>) {
    super();
    this.orchestrationId = uuidv4();
    
    // Default configuration
    this.config = {
      phases: 1,  // Default to single phase
      topResultsPerPhase: 10,
      searchesPerResult: 10,
      parallelLimit: 10,
      timeout: 60000,
      ...config
    };
    
    this.initializeAgents();
  }

  private initializeAgents(): void {
    this.agents = [
      new AcademicRagAgent(),
      new TechnicalRagAgent(),
      new NewsRagAgent(),
      new PatentRagAgent(),
      new CommunityRagAgent(),
      new EnterpriseRagAgent(),
      new OpenSourceRagAgent(),
      new ResearchLabRagAgent(),
      new StartupRagAgent(),
      new BenchmarkRagAgent()
    ];

    // Attach event listeners
    this.agents.forEach(agent => {
      agent.on('status_change', (state: AgentState) => {
        this.broadcastEvent({
          type: 'agent_update',
          agentId: agent.id,
          phase: state.currentPhase,
          data: state,
          timestamp: new Date()
        });
      });

      agent.on('result_found', (result: RagResearchResult) => {
        this.broadcastEvent({
          type: 'result_found',
          agentId: agent.id,
          phase: result.phase,
          data: result,
          timestamp: new Date()
        });
      });

      agent.on('error', (error: Error) => {
        this.broadcastEvent({
          type: 'error',
          agentId: agent.id,
          data: { message: error.message },
          timestamp: new Date()
        });
      });
    });
  }

  /**
   * Start WebSocket server for monitoring
   */
  startMonitoringServer(port: number = 8080): void {
    this.httpServer = http.createServer();
    this.wsServer = new WebSocket.Server({ server: this.httpServer });

    this.wsServer.on('connection', (ws: WebSocket) => {
      console.log('🔌 New monitoring client connected');
      this.clients.add(ws);

      // Send current state
      ws.send(JSON.stringify({
        type: 'initial_state',
        data: {
          orchestrationId: this.orchestrationId,
          config: this.config,
          agents: this.agents.map(a => a.getState()),
          phaseResults: Array.from(this.phaseResults.entries())
        }
      }));

      ws.on('close', () => {
        this.clients.delete(ws);
      });
    });

    this.httpServer.listen(port, () => {
      console.log(`📡 WebSocket monitoring server running on ws://localhost:${port}`);
    });
  }

  private broadcastEvent(event: OrchestrationEvent): void {
    const message = JSON.stringify(event);
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
    this.emit('orchestration_event', event);
  }

  /**
   * Execute multi-level research
   */
  async executeResearch(query: string): Promise<{
    results: RagResearchResult[],
    consensus: Map<string, number>,
    phaseResults: Map<number, RagResearchResult[]>,
    summary: string,
    metrics: any
  }> {
    console.log('\n🚀 Starting Multi-Level RAG Research Orchestration');
    console.log(`📝 Query: "${query}"`);
    console.log(`🔄 Phases: ${this.config.phases}`);
    console.log(`🤖 Agents: ${this.agents.length}`);
    console.log('=' .repeat(60));

    this.startTime = new Date();
    let currentQuery = query;
    let allResults: RagResearchResult[] = [];

    // Execute each phase
    for (let phase = 1; phase <= this.config.phases; phase++) {
      console.log(`\n📊 PHASE ${phase} of ${this.config.phases}`);
      console.log('=' .repeat(40));
      
      this.broadcastEvent({
        type: 'phase_started',
        phase,
        data: { 
          phase, 
          totalPhases: this.config.phases,
          query: currentQuery 
        },
        timestamp: new Date()
      });

      if (phase === 1) {
        // Phase 1: Initial broad search
        const phaseResults = await this.executePhase1(currentQuery);
        this.phaseResults.set(phase, phaseResults);
        allResults = [...allResults, ...phaseResults];
        
      } else {
        // Phase 2+: Deep-dive into top results from previous phase
        const previousConsensus = this.phaseConsensus.get(phase - 1);
        if (!previousConsensus) break;
        
        const topResults = Array.from(previousConsensus.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, this.config.topResultsPerPhase);
        
        console.log(`\n🔍 Deep-diving into top ${topResults.length} results from Phase ${phase - 1}`);
        console.log(`📊 Total searches in this phase: ${topResults.length * this.agents.length * this.config.searchesPerResult}`);
        
        this.broadcastEvent({
          type: 'deep_dive_started',
          phase,
          data: { 
            topResults: topResults.map(r => r[0]),
            totalSearches: topResults.length * this.agents.length * this.config.searchesPerResult
          },
          timestamp: new Date()
        });
        
        const phaseResults = await this.executeDeepDivePhase(topResults, phase);
        this.phaseResults.set(phase, phaseResults);
        allResults = [...allResults, ...phaseResults];
      }

      // Build consensus for this phase
      const consensus = await this.buildConsensus(this.phaseResults.get(phase) || [], phase);
      this.phaseConsensus.set(phase, consensus);
      
      this.broadcastEvent({
        type: 'phase_completed',
        phase,
        data: { 
          phase,
          resultsCount: this.phaseResults.get(phase)?.length || 0,
          topResults: Array.from(consensus.entries()).slice(0, 5)
        },
        timestamp: new Date()
      });
    }

    // Final consensus across all phases
    const finalConsensus = await this.buildFinalConsensus(allResults);
    
    this.endTime = new Date();
    const executionTime = (this.endTime.getTime() - this.startTime.getTime()) / 1000;

    // Metrics
    const metrics = {
      totalPhases: this.config.phases,
      totalAgents: this.agents.length,
      successfulAgents: this.agents.filter(a => a.status === AgentStatus.COMPLETED).length,
      totalResults: allResults.length,
      resultsByPhase: Array.from(this.phaseResults.entries()).map(([p, r]) => ({
        phase: p,
        count: r.length
      })),
      executionTime: `${executionTime}s`,
      averageRelevance: allResults.reduce((sum, r) => sum + r.relevance, 0) / allResults.length,
      averageConfidence: allResults.reduce((sum, r) => sum + r.confidence, 0) / allResults.length
    };

    const summary = this.generateSummary(finalConsensus, allResults);

    console.log('\n📈 Final Execution Metrics:');
    Object.entries(metrics).forEach(([key, value]) => {
      if (key !== 'resultsByPhase') {
        console.log(`  ${key}: ${typeof value === 'number' ? value.toFixed(2) : value}`);
      }
    });
    
    console.log('\n📊 Results by Phase:');
    metrics.resultsByPhase.forEach(p => {
      console.log(`  Phase ${p.phase}: ${p.count} results`);
    });

    return {
      results: allResults,
      consensus: finalConsensus,
      phaseResults: this.phaseResults,
      summary,
      metrics
    };
  }

  /**
   * Execute Phase 1: Initial broad search
   */
  private async executePhase1(query: string): Promise<RagResearchResult[]> {
    console.log('\n🔍 Phase 1: Initial Broad Search');
    
    const researchPromises = this.agents.map(agent => 
      agent.execute(query, 1).catch(err => {
        console.error(`❌ Agent ${agent.type} failed:`, err.message);
        return [];
      })
    );

    const agentResults = await Promise.all(researchPromises);
    const results = agentResults.flat();
    
    console.log(`✅ Phase 1 complete: ${results.length} results found`);
    return results;
  }

  /**
   * Execute Deep-Dive Phase: Search based on top results
   */
  private async executeDeepDivePhase(
    topResults: [string, number][],
    phase: number
  ): Promise<RagResearchResult[]> {
    console.log(`\n🔬 Phase ${phase}: Deep-Dive Analysis`);
    
    const allDeepResults: RagResearchResult[] = [];
    let searchCount = 0;
    const totalSearches = topResults.length * this.agents.length;
    
    // For each top result, have each agent do deep-dive searches
    for (const [resultTitle, score] of topResults) {
      console.log(`\n  🎯 Deep-diving into: "${resultTitle}" (score: ${score.toFixed(2)})`);
      
      // Find the original result object
      const previousResults = this.phaseResults.get(phase - 1) || [];
      const parentResult = previousResults.find(r => r.title === resultTitle);
      
      if (!parentResult) continue;
      
      // Each agent performs multiple searches on this result
      const deepDivePromises = this.agents.map(async agent => {
        searchCount++;
        console.log(`    🔍 [${searchCount}/${totalSearches}] ${agent.type} agent searching...`);
        
        const deepResults = await agent.executeDeepDive(parentResult, phase).catch(err => {
          console.error(`    ❌ ${agent.type} deep-dive failed:`, err.message);
          return [];
        });
        
        return deepResults;
      });
      
      const agentDeepResults = await Promise.all(deepDivePromises);
      allDeepResults.push(...agentDeepResults.flat());
    }
    
    console.log(`✅ Phase ${phase} complete: ${allDeepResults.length} deep results found`);
    return allDeepResults;
  }

  /**
   * Build consensus for a phase
   */
  private async buildConsensus(
    phaseResults: RagResearchResult[],
    phase: number
  ): Promise<Map<string, number>> {
    console.log(`\n🗳️ Building consensus for Phase ${phase}...`);
    
    this.broadcastEvent({
      type: 'voting_started',
      phase,
      data: { totalResults: phaseResults.length },
      timestamp: new Date()
    });

    const votingPromises = this.agents.map(agent => 
      agent.voteOnResults(phaseResults)
    );
    
    const votes = await Promise.all(votingPromises);
    
    // Aggregate votes
    const consensus = new Map<string, number>();
    votes.forEach(agentVotes => {
      agentVotes.forEach((score, title) => {
        consensus.set(title, (consensus.get(title) || 0) + score);
      });
    });

    // Sort and display top results
    const sortedResults = Array.from(consensus.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    console.log(`\n🏆 Top Phase ${phase} Results:`);
    sortedResults.forEach(([title, score], index) => {
      console.log(`  ${index + 1}. ${title} (Score: ${score.toFixed(2)})`);
    });

    this.broadcastEvent({
      type: 'consensus_reached',
      phase,
      data: { topResults: sortedResults },
      timestamp: new Date()
    });

    return consensus;
  }

  /**
   * Build final consensus across all phases
   */
  private async buildFinalConsensus(allResults: RagResearchResult[]): Promise<Map<string, number>> {
    console.log('\n🎯 Building Final Consensus Across All Phases...');
    
    const votingPromises = this.agents.map(agent => 
      agent.voteOnResults(allResults)
    );
    
    const votes = await Promise.all(votingPromises);
    
    const consensus = new Map<string, number>();
    votes.forEach(agentVotes => {
      agentVotes.forEach((score, title) => {
        // Weight by phase depth
        const result = allResults.find(r => r.title === title);
        const phaseWeight = result ? (1 + (result.phase - 1) * 0.2) : 1.0;
        consensus.set(title, (consensus.get(title) || 0) + score * phaseWeight);
      });
    });
    
    return consensus;
  }

  /**
   * Generate summary
   */
  private generateSummary(consensus: Map<string, number>, allResults: RagResearchResult[]): string {
    const topResults = Array.from(consensus.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    
    const phaseBreakdown = Array.from(this.phaseResults.entries())
      .map(([phase, results]) => `  - Phase ${phase}: ${results.length} results`)
      .join('\n');
    
    return `
# Multi-Level RAG Research Summary

## Configuration
- Total Phases: ${this.config.phases}
- Top Results Per Phase: ${this.config.topResultsPerPhase}
- Searches Per Result: ${this.config.searchesPerResult}

## Phase Breakdown
${phaseBreakdown}

## Top Discoveries (Weighted by Depth)
${topResults.map(([title, score], i) => `${i + 1}. **${title}** (Score: ${score.toFixed(2)})`).join('\n')}

## Key Insights
- Phase 1 provided broad coverage across ${this.agents.length} specialized domains
${this.config.phases > 1 ? `- Phase 2 deep-dived into top ${this.config.topResultsPerPhase} results with ${this.config.topResultsPerPhase * this.agents.length} searches` : ''}
${this.config.phases > 2 ? `- Additional phases provided progressive refinement and deeper analysis` : ''}
- Total results analyzed: ${allResults.length}
- Average relevance: ${(allResults.reduce((sum, r) => sum + r.relevance, 0) / allResults.length).toFixed(2)}
- Average confidence: ${(allResults.reduce((sum, r) => sum + r.confidence, 0) / allResults.length).toFixed(2)}
`;
  }

  /**
   * Stop the orchestrator
   */
  stop(): void {
    if (this.wsServer) {
      this.clients.forEach(client => client.close());
      this.wsServer.close();
    }
    if (this.httpServer) {
      this.httpServer.close();
    }
    console.log('\n🛑 Orchestrator stopped');
  }
}

// Export for use
export default MultiLevelRagOrchestrator;