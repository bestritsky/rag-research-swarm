import { Injectable } from '@nestjs/common';
import { Vote, BaseService } from '@research-swarm/core';

@Injectable()
export class ConfidenceVotingStrategy extends BaseService {
  constructor() {
    super('ConfidenceVotingStrategy');
  }

  async determineWinners(votes: Vote[]): Promise<string[]> {
    if (votes.length === 0) return [];

    // Sort votes by confidence-weighted score
    const weightedVotes = votes.map(vote => ({
      resultId: vote.resultId,
      weightedScore: vote.score * vote.confidence,
      originalVote: vote,
    }));

    weightedVotes.sort((a, b) => b.weightedScore - a.weightedScore);

    // Calculate threshold for winners (top 40% or minimum 2)
    const threshold = weightedVotes[0].weightedScore * 0.8;
    const minWinners = Math.min(2, votes.length);
    
    const winners: string[] = [];
    
    for (let i = 0; i < weightedVotes.length; i++) {
      if (i < minWinners || weightedVotes[i].weightedScore >= threshold) {
        winners.push(weightedVotes[i].resultId);
      } else {
        break;
      }
    }

    this.logInfo(`Confidence voting selected ${winners.length} winners from ${votes.length} votes`);
    
    return winners;
  }
}