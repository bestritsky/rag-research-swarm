import { AgentType } from './agent.interface';
import { QueryComplexity, QueryDomain } from './research.interface';

export interface PerformanceMetric {
  agentId: string;
  agentType: AgentType;
  queryDomain: QueryDomain;
  successRate: number;
  averageTime: number;
  confidenceScore: number;
  sampleSize: number;
  lastUpdated: Date;
}

export interface OptimizationRecommendation {
  type: 'agent_selection' | 'parameter_tuning' | 'resource_allocation' | 'strategy_change';
  target: string;
  currentValue: any;
  recommendedValue: any;
  expectedImprovement: number;
  confidence: number;
  rationale: string;
}

export interface FeedbackData {
  queryId: string;
  userRating?: number;
  accuracy?: number;
  relevance?: number;
  completeness?: number;
  timeliness?: number;
  comments?: string;
  timestamp: Date;
}

export interface LearningModel {
  modelId: string;
  type: 'classification' | 'regression' | 'clustering' | 'ranking';
  version: string;
  trainingData: number;
  accuracy: number;
  lastTrained: Date;
  parameters: Record<string, any>;
}

export interface PredictionResult {
  queryComplexity: QueryComplexity;
  recommendedAgents: AgentType[];
  estimatedTime: number;
  confidence: number;
  alternativeStrategies?: Array<{
    agents: AgentType[];
    confidence: number;
  }>;
}

export interface IIntelligenceService {
  predictQueryComplexity(query: string): Promise<QueryComplexity>;
  
  recommendAgents(
    query: string,
    complexity: QueryComplexity,
    domains: QueryDomain[]
  ): Promise<AgentType[]>;
  
  analyzePerformance(timeWindow: number): Promise<PerformanceMetric[]>;
  
  generateOptimizations(): Promise<OptimizationRecommendation[]>;
  
  processFeedback(feedback: FeedbackData): Promise<void>;
  
  trainModel(modelType: string, data: any[]): Promise<LearningModel>;
  
  predict(query: string): Promise<PredictionResult>;
}