export enum QueryComplexity {
  SIMPLE = 'simple',
  MODERATE = 'moderate',
  COMPLEX = 'complex',
  EXPERT = 'expert',
}

export enum QueryDomain {
  ACADEMIC = 'academic',
  TECHNICAL = 'technical',
  BUSINESS = 'business',
  SCIENTIFIC = 'scientific',
  GENERAL = 'general',
  MEDICAL = 'medical',
  LEGAL = 'legal',
  ENGINEERING = 'engineering',
}

export interface ResearchQuery {
  id: string;
  query: string;
  complexity: QueryComplexity;
  domains: QueryDomain[];
  timestamp: Date;
  userId?: string;
  context?: Record<string, any>;
  requiredAgents?: string[];
  timeout?: number;
  priority?: number;
  language?: string;
  keywords?: string[];
  embeddings?: number[];
}

export interface ResearchSource {
  type: string;
  url?: string;
  title: string;
  authors?: string[];
  date?: Date;
  relevance: number;
  credibility: number;
  citations?: number;
  abstract?: string;
}

export interface ResearchFindings {
  summary: string;
  keyPoints: string[];
  evidence: string[];
  confidence: number;
  limitations: string[];
  recommendations: string[];
}

export interface ResearchResult {
  queryId: string;
  agentId: string;
  agentType: string;
  findings: ResearchFindings;
  sources: ResearchSource[];
  processingTime: number;
  timestamp: Date;
  confidence: number;
  metadata?: Record<string, any>;
  errors?: string[];
  warnings?: string[];
}