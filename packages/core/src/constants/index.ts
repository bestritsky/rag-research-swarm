export const QUEUE_NAMES = {
  QUERY_PROCESSING: 'query-processing',
  AGENT_TASKS: 'agent-tasks',
  VOTING: 'voting',
  SYNTHESIS: 'synthesis',
  INTELLIGENCE: 'intelligence',
  NOTIFICATIONS: 'notifications',
} as const;

export const REDIS_KEYS = {
  AGENT_STATUS: 'agent:status',
  QUERY_CACHE: 'query:cache',
  METRICS: 'metrics',
  SESSION: 'session',
  RESULTS: 'results',
} as const;

export const TIMEOUTS = {
  AGENT_PROCESSING: 30000,
  VOTING_COLLECTION: 10000,
  SYNTHESIS: 20000,
  CACHE_TTL: 3600,
  SESSION_TTL: 86400,
} as const;

export const LIMITS = {
  MAX_CONCURRENT_QUERIES: 100,
  MAX_AGENTS_PER_QUERY: 10,
  MAX_RETRIES: 3,
  MAX_QUERY_LENGTH: 5000,
  MAX_RESULTS_PER_AGENT: 50,
} as const;

export const WEIGHTS = {
  RELEVANCE: 0.3,
  CREDIBILITY: 0.25,
  RECENCY: 0.15,
  CONFIDENCE: 0.3,
} as const;

export const ERROR_CODES = {
  AGENT_TIMEOUT: 'AGENT_001',
  AGENT_ERROR: 'AGENT_002',
  QUERY_INVALID: 'QUERY_001',
  VOTING_FAILED: 'VOTE_001',
  SYNTHESIS_FAILED: 'SYNTH_001',
  RATE_LIMIT: 'LIMIT_001',
} as const;