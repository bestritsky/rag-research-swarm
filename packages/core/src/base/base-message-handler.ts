import { Logger } from '@nestjs/common';
import { IMessage, MessageHandler, MessageType } from '../interfaces/message.interface';

export abstract class BaseMessageHandler<T = any, R = any> implements MessageHandler<T, R> {
  protected readonly logger: Logger;
  protected readonly supportedTypes: Set<MessageType>;

  constructor(
    protected readonly handlerName: string,
    supportedTypes: MessageType[]
  ) {
    this.logger = new Logger(handlerName);
    this.supportedTypes = new Set(supportedTypes);
  }

  async handle(message: IMessage<T>): Promise<R> {
    if (!this.canHandle(message.type)) {
      throw new Error(`Handler ${this.handlerName} cannot handle message type ${message.type}`);
    }

    this.logger.log(`Handling message ${message.id} of type ${message.type}`);
    
    try {
      await this.validateMessage(message);
      const result = await this.processMessage(message);
      await this.postProcess(message, result);
      
      return result;
    } catch (error) {
      this.logger.error(`Error handling message ${message.id}:`, error);
      await this.handleError(message, error as Error);
      throw error;
    }
  }

  canHandle(messageType: MessageType): boolean {
    return this.supportedTypes.has(messageType);
  }

  protected async validateMessage(message: IMessage<T>): Promise<void> {
    if (!message.id) {
      throw new Error('Message ID is required');
    }
    
    if (!message.metadata?.correlationId) {
      throw new Error('Correlation ID is required');
    }
    
    await this.validatePayload(message.payload);
  }

  protected abstract validatePayload(payload: T): Promise<void>;
  
  protected abstract processMessage(message: IMessage<T>): Promise<R>;
  
  protected async postProcess(message: IMessage<T>, result: R): Promise<void> {
    this.logger.debug(`Post-processing message ${message.id}`);
  }
  
  protected async handleError(message: IMessage<T>, error: Error): Promise<void> {
    this.logger.error(`Error in ${this.handlerName} for message ${message.id}: ${error.message}`);
  }
}