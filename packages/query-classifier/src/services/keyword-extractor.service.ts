import { Injectable } from '@nestjs/common';
import { BaseService, TextUtils } from '@research-swarm/core';

@Injectable()
export class KeywordExtractorService extends BaseService {
  private stopWords: Set<string>;

  constructor() {
    super('KeywordExtractorService');
    this.initializeStopWords();
  }

  private initializeStopWords(): void {
    this.stopWords = new Set([
      'the', 'is', 'at', 'which', 'on', 'a', 'an', 'as', 'are', 'was',
      'been', 'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
      'would', 'should', 'could', 'may', 'might', 'must', 'can', 'shall',
      'to', 'of', 'in', 'for', 'with', 'by', 'from', 'about', 'into',
      'through', 'during', 'before', 'after', 'above', 'below', 'between',
      'under', 'again', 'further', 'then', 'once', 'here', 'there', 'when',
      'where', 'why', 'how', 'all', 'both', 'each', 'few', 'more', 'most',
      'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same',
      'so', 'than', 'too', 'very', 'just', 'but', 'and', 'or', 'if',
    ]);
  }

  async extractKeywords(query: string): Promise<string[]> {
    const processedText = this.preprocessText(query);
    
    const nGrams = [
      ...this.extractNGrams(processedText, 1),
      ...this.extractNGrams(processedText, 2),
      ...this.extractNGrams(processedText, 3),
    ];

    const scored = this.scoreKeywords(nGrams, processedText);
    const filtered = this.filterKeywords(scored);
    
    return filtered.slice(0, 15);
  }

  private preprocessText(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private extractNGrams(text: string, n: number): string[] {
    const words = text.split(' ').filter(w => w.length > 0);
    const nGrams: string[] = [];

    for (let i = 0; i <= words.length - n; i++) {
      const gram = words.slice(i, i + n).join(' ');
      if (this.isValidNGram(gram, n)) {
        nGrams.push(gram);
      }
    }

    return nGrams;
  }

  private isValidNGram(gram: string, n: number): boolean {
    const words = gram.split(' ');
    
    if (n === 1) {
      return !this.stopWords.has(words[0]) && words[0].length > 2;
    }
    
    const nonStopWords = words.filter(w => !this.stopWords.has(w));
    return nonStopWords.length >= Math.ceil(n / 2);
  }

  private scoreKeywords(keywords: string[], text: string): ScoredKeyword[] {
    const wordFreq = this.calculateWordFrequency(text);
    const scored: ScoredKeyword[] = [];

    for (const keyword of keywords) {
      const words = keyword.split(' ');
      let score = 0;

      score += words.length * 0.5;
      
      for (const word of words) {
        score += wordFreq.get(word) || 0;
        score += this.getWordImportance(word);
      }

      score += this.getPositionBoost(keyword, text);
      
      scored.push({ keyword, score });
    }

    return scored.sort((a, b) => b.score - a.score);
  }

  private calculateWordFrequency(text: string): Map<string, number> {
    const freq = new Map<string, number>();
    const words = text.split(' ');

    for (const word of words) {
      freq.set(word, (freq.get(word) || 0) + 1);
    }

    const maxFreq = Math.max(...freq.values());
    
    for (const [word, count] of freq.entries()) {
      freq.set(word, count / maxFreq);
    }

    return freq;
  }

  private getWordImportance(word: string): number {
    const importantPrefixes = ['meta', 'hyper', 'super', 'multi', 'inter', 'trans'];
    const importantSuffixes = ['tion', 'ment', 'ness', 'ity', 'ism', 'ology'];
    
    let importance = 0;

    if (word.length > 7) importance += 0.3;
    
    if (/[A-Z]/.test(word)) importance += 0.5;
    
    if (importantPrefixes.some(prefix => word.startsWith(prefix))) {
      importance += 0.2;
    }
    
    if (importantSuffixes.some(suffix => word.endsWith(suffix))) {
      importance += 0.2;
    }
    
    if (/\d/.test(word)) importance += 0.1;

    return importance;
  }

  private getPositionBoost(keyword: string, text: string): number {
    const position = text.indexOf(keyword);
    const textLength = text.length;
    
    if (position === -1) return 0;
    
    const relativePosition = position / textLength;
    
    if (relativePosition < 0.2) return 0.5;
    if (relativePosition < 0.5) return 0.3;
    return 0.1;
  }

  private filterKeywords(scored: ScoredKeyword[]): string[] {
    const seen = new Set<string>();
    const filtered: string[] = [];

    for (const { keyword, score } of scored) {
      const words = keyword.split(' ');
      
      let isSubset = false;
      for (const existing of seen) {
        if (existing.includes(keyword) || keyword.includes(existing)) {
          if (existing.length > keyword.length) {
            isSubset = true;
            break;
          }
        }
      }

      if (!isSubset && score > 0.1) {
        filtered.push(keyword);
        seen.add(keyword);
      }
    }

    return filtered;
  }
}

interface ScoredKeyword {
  keyword: string;
  score: number;
}