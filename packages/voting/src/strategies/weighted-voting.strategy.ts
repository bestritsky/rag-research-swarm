import { Injectable } from '@nestjs/common';
import { Vote, BaseService, AgentType } from '@research-swarm/core';

@Injectable()
export class WeightedVotingStrategy extends BaseService {
  private agentWeights: Map<string, number>;

  constructor() {
    super('WeightedVotingStrategy');
    
    // Initialize agent weights based on expertise
    this.agentWeights = new Map([
      [AgentType.ACADEMIC, 1.2],
      [AgentType.META_ANALYSIS, 1.15],
      [AgentType.PATENT, 1.1],
      [AgentType.STANDARDS, 1.1],
      [AgentType.OPEN_SOURCE, 1.0],
      [AgentType.CONFERENCE, 1.0],
      [AgentType.DATASET, 1.0],
      [AgentType.INTERNATIONAL, 0.95],
      [AgentType.EDUCATIONAL, 0.9],
      [AgentType.COMMUNITY, 0.85],
    ]);
  }

  async determineWinners(votes: Vote[]): Promise<string[]> {
    if (votes.length === 0) return [];

    // Group votes by result ID and calculate weighted scores
    const resultScores = new Map<string, number>();
    const resultVotes = new Map<string, Vote[]>();

    for (const vote of votes) {
      const agentType = this.extractAgentType(vote.agentId);
      const weight = this.agentWeights.get(agentType) || 1.0;
      const weightedScore = vote.score * weight * vote.confidence;

      const currentScore = resultScores.get(vote.resultId) || 0;
      resultScores.set(vote.resultId, currentScore + weightedScore);

      const currentVotes = resultVotes.get(vote.resultId) || [];
      currentVotes.push(vote);
      resultVotes.set(vote.resultId, currentVotes);
    }

    // Sort by weighted score
    const sortedResults = Array.from(resultScores.entries())
      .sort((a, b) => b[1] - a[1]);

    // Select winners based on score distribution
    const winners: string[] = [];
    const topScore = sortedResults[0][1];
    const threshold = topScore * 0.75;
    const minWinners = Math.min(3, sortedResults.length);

    for (let i = 0; i < sortedResults.length; i++) {
      const [resultId, score] = sortedResults[i];
      
      if (i < minWinners || score >= threshold) {
        winners.push(resultId);
      } else {
        break;
      }
    }

    this.logInfo(
      `Weighted voting selected ${winners.length} winners from ${votes.length} votes. ` +
      `Top score: ${topScore.toFixed(2)}`,
    );

    return winners;
  }

  private extractAgentType(agentId: string): AgentType {
    // Extract agent type from agent ID
    // Format: "agent-{type}" or just return a default
    const match = agentId.match(/agent-(.+)/);
    if (match) {
      return match[1] as AgentType;
    }
    
    // Try to find the agent type in the ID
    for (const type of Object.values(AgentType)) {
      if (agentId.toLowerCase().includes(type.toLowerCase())) {
        return type;
      }
    }
    
    return AgentType.OPEN_SOURCE; // Default
  }
}