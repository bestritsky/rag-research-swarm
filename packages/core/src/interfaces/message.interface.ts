export enum MessageType {
  QUERY_REQUEST = 'query_request',
  QUERY_RESPONSE = 'query_response',
  AGENT_ASSIGNMENT = 'agent_assignment',
  VOTE_REQUEST = 'vote_request',
  VOTE_RESPONSE = 'vote_response',
  SYNTHESIS_REQUEST = 'synthesis_request',
  SYNTHESIS_RESPONSE = 'synthesis_response',
  HEALTH_CHECK = 'health_check',
  METRICS_UPDATE = 'metrics_update',
  ERROR = 'error',
}

export enum MessagePriority {
  LOW = 0,
  NORMAL = 1,
  HIGH = 2,
  CRITICAL = 3,
}

export interface MessageMetadata {
  correlationId: string;
  timestamp: Date;
  source: string;
  destination?: string;
  retryCount?: number;
  maxRetries?: number;
  timeout?: number;
}

export interface IMessage<T = any> {
  id: string;
  type: MessageType;
  priority: MessagePriority;
  payload: T;
  metadata: MessageMetadata;
  createdAt: Date;
  updatedAt?: Date;
}

export interface MessageHandler<T = any, R = any> {
  handle(message: IMessage<T>): Promise<R>;
  canHandle(messageType: MessageType): boolean;
}