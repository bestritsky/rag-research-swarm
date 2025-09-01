import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ResearchService } from './research.service';
import { CreateQueryDto, QueryResponseDto, ResultSummaryDto } from '@research-swarm/core';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('research')
@Controller('research')
@UseInterceptors(ClassSerializerInterceptor)
@UseGuards(ThrottlerGuard)
export class ResearchController {
  constructor(private readonly researchService: ResearchService) {}

  @Post('query')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a new research query' })
  @ApiResponse({ status: 201, description: 'Query submitted successfully', type: QueryResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid query data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async submitQuery(@Body() createQueryDto: CreateQueryDto): Promise<QueryResponseDto> {
    return this.researchService.submitQuery(createQueryDto);
  }

  @Get('query/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get query status and results' })
  @ApiResponse({ status: 200, description: 'Query details retrieved', type: ResultSummaryDto })
  @ApiResponse({ status: 404, description: 'Query not found' })
  async getQueryResult(@Param('id') id: string): Promise<ResultSummaryDto> {
    return this.researchService.getQueryResult(id);
  }

  @Get('queries')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user query history' })
  @ApiResponse({ status: 200, description: 'Query history retrieved' })
  async getQueryHistory(
    @Query('limit') limit: number = 10,
    @Query('offset') offset: number = 0,
  ): Promise<QueryResponseDto[]> {
    return this.researchService.getQueryHistory(limit, offset);
  }

  @Post('query/:id/feedback')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit feedback for a query result' })
  @ApiResponse({ status: 201, description: 'Feedback submitted successfully' })
  @ApiResponse({ status: 404, description: 'Query not found' })
  async submitFeedback(
    @Param('id') id: string,
    @Body() feedback: any,
  ): Promise<{ message: string }> {
    await this.researchService.submitFeedback(id, feedback);
    return { message: 'Feedback submitted successfully' };
  }
}