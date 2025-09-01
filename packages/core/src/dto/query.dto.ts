import { IsString, IsEnum, IsOptional, IsArray, IsNumber, Min, Max, MaxLength } from 'class-validator';
import { QueryComplexity, QueryDomain } from '../interfaces/research.interface';

export class CreateQueryDto {
  @IsString()
  @MaxLength(5000)
  query: string;

  @IsOptional()
  @IsEnum(QueryComplexity)
  complexity?: QueryComplexity;

  @IsOptional()
  @IsArray()
  @IsEnum(QueryDomain, { each: true })
  domains?: QueryDomain[];

  @IsOptional()
  @IsString()
  userId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requiredAgents?: string[];

  @IsOptional()
  @IsNumber()
  @Min(1000)
  @Max(300000)
  timeout?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(3)
  priority?: number;

  @IsOptional()
  @IsString()
  language?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keywords?: string[];
}

export class QueryResponseDto {
  id: string;
  status: string;
  createdAt: Date;
  estimatedCompletionTime?: number;
  assignedAgents?: string[];
}