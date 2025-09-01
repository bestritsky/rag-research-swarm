export default () => ({
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0', 10),
  },

  database: {
    url: process.env.DATABASE_URL,
  },

  aws: {
    region: process.env.AWS_REGION || 'us-east-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    endpoint: process.env.AWS_ENDPOINT,
  },

  sqs: {
    endpoint: process.env.SQS_ENDPOINT,
    queuePrefix: process.env.SQS_QUEUE_PREFIX || 'research-swarm',
  },

  dynamodb: {
    endpoint: process.env.DYNAMODB_ENDPOINT,
    tablePrefix: process.env.DYNAMODB_TABLE_PREFIX || 'research_swarm',
  },

  s3: {
    bucket: process.env.S3_BUCKET || 'research-swarm-data',
    endpoint: process.env.S3_ENDPOINT,
  },

  pinecone: {
    apiKey: process.env.PINECONE_API_KEY,
    environment: process.env.PINECONE_ENVIRONMENT,
    indexName: process.env.PINECONE_INDEX_NAME || 'research-swarm',
  },

  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
    embeddingModel: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
  },

  auth: {
    jwtSecret: process.env.JWT_SECRET || 'development-secret',
    jwtExpiration: process.env.JWT_EXPIRATION || '7d',
  },

  rateLimiting: {
    ttl: parseInt(process.env.RATE_LIMIT_TTL || '60', 10),
    limit: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  },

  agents: {
    maxConcurrent: parseInt(process.env.MAX_CONCURRENT_AGENTS || '10', 10),
    timeoutMs: parseInt(process.env.AGENT_TIMEOUT_MS || '30000', 10),
    retryAttempts: parseInt(process.env.AGENT_RETRY_ATTEMPTS || '3', 10),
  },

  voting: {
    timeoutMs: parseInt(process.env.VOTING_TIMEOUT_MS || '10000', 10),
    minimumVotes: parseInt(process.env.MINIMUM_VOTES_REQUIRED || '3', 10),
    consensusThreshold: parseFloat(process.env.CONSENSUS_THRESHOLD || '0.7'),
  },

  synthesis: {
    timeoutMs: parseInt(process.env.SYNTHESIS_TIMEOUT_MS || '20000', 10),
    maxLength: parseInt(process.env.MAX_SYNTHESIS_LENGTH || '5000', 10),
    includeConflicts: process.env.INCLUDE_CONFLICTS === 'true',
  },

  intelligence: {
    modelPath: process.env.ML_MODEL_PATH || './models',
    feedbackEnabled: process.env.FEEDBACK_COLLECTION_ENABLED === 'true',
    autoOptimization: process.env.AUTO_OPTIMIZATION_ENABLED === 'true',
  },

  monitoring: {
    metricsEnabled: process.env.METRICS_ENABLED === 'true',
    flushInterval: parseInt(process.env.METRICS_FLUSH_INTERVAL || '10000', 10),
    healthCheckInterval: parseInt(process.env.HEALTH_CHECK_INTERVAL || '30000', 10),
  },

  bullBoard: {
    port: parseInt(process.env.BULL_BOARD_PORT || '3001', 10),
    username: process.env.BULL_BOARD_USERNAME || 'admin',
    password: process.env.BULL_BOARD_PASSWORD || 'admin',
  },
});