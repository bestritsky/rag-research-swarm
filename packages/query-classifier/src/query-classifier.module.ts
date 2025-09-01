import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ClassifierService } from './services/classifier.service';
import { ComplexityAnalyzerService } from './services/complexity-analyzer.service';
import { DomainIdentifierService } from './services/domain-identifier.service';
import { KeywordExtractorService } from './services/keyword-extractor.service';
import { QueryProcessor } from './processors/query.processor';
import { 
  QueueService, 
  CacheService, 
  MetricsService, 
  LoggerService,
  QUEUE_NAMES 
} from '@research-swarm/core';

@Module({
  imports: [
    BullModule.registerQueue(
      { name: QUEUE_NAMES.QUERY_PROCESSING },
      { name: QUEUE_NAMES.AGENT_TASKS },
    ),
  ],
  providers: [
    ClassifierService,
    ComplexityAnalyzerService,
    DomainIdentifierService,
    KeywordExtractorService,
    QueryProcessor,
    QueueService,
    CacheService,
    MetricsService,
    LoggerService,
  ],
  exports: [
    ClassifierService,
    ComplexityAnalyzerService,
    DomainIdentifierService,
    KeywordExtractorService,
  ],
})
export class QueryClassifierModule {}