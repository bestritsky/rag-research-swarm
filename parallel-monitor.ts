#!/usr/bin/env ts-node

import 'reflect-metadata';
import * as blessed from 'blessed';
import * as WebSocket from 'ws';
import { AgentStatus, RagAgentType } from './rag-research-orchestrator';

/**
 * Terminal-based Parallel Monitor Dashboard
 * Shows all 10 agents working in parallel with live updates
 */

interface AgentDisplay {
  box: any;
  progressBar: any;
  agentType: string;
  status: string;
  progress: number;
  resultsFound: number;
}

class ParallelMonitor {
  private screen: any;
  private agents: Map<string, AgentDisplay> = new Map();
  private orchestrationBox: any;
  private resultsBox: any;
  private metricsBox: any;
  private logBox: any;
  private ws?: WebSocket;
  private startTime: Date = new Date();

  constructor() {
    this.initializeScreen();
    this.createLayout();
  }

  private initializeScreen(): void {
    this.screen = blessed.screen({
      smartCSR: true,
      title: 'RAG Research Parallel Monitor',
      fullUnicode: true
    });

    // Quit on Escape, q, or Control-C
    this.screen.key(['escape', 'q', 'C-c'], () => {
      if (this.ws) {
        this.ws.close();
      }
      return process.exit(0);
    });
  }

  private createLayout(): void {
    // Title
    const title = blessed.box({
      top: 0,
      left: 0,
      width: '100%',
      height: 3,
      content: '{center}🚀 RAG RESEARCH ORCHESTRATOR - PARALLEL EXECUTION MONITOR 🚀{/center}\n{center}Press q or ESC to exit{/center}',
      tags: true,
      style: {
        fg: 'cyan',
        bold: true,
        border: {
          fg: 'cyan'
        }
      }
    });

    // Orchestration Status (Top)
    this.orchestrationBox = blessed.box({
      label: ' 📊 Orchestration Status ',
      top: 3,
      left: 0,
      width: '100%',
      height: 5,
      border: {
        type: 'line'
      },
      style: {
        border: {
          fg: 'green'
        }
      },
      tags: true,
      content: 'Status: Initializing...'
    });

    // Agent Lanes (Middle) - 10 parallel lanes
    const agentContainer = blessed.box({
      label: ' 🤖 Agent Parallel Execution ',
      top: 8,
      left: 0,
      width: '100%',
      height: 23,
      border: {
        type: 'line'
      },
      style: {
        border: {
          fg: 'yellow'
        }
      }
    });

    // Create 10 agent display boxes (2 rows of 5)
    const agentTypes = [
      RagAgentType.ACADEMIC,
      RagAgentType.TECHNICAL,
      RagAgentType.NEWS,
      RagAgentType.PATENT,
      RagAgentType.COMMUNITY,
      RagAgentType.ENTERPRISE,
      RagAgentType.OPENSOURCE,
      RagAgentType.RESEARCH,
      RagAgentType.STARTUP,
      RagAgentType.BENCHMARK
    ];

    agentTypes.forEach((type, index) => {
      const row = Math.floor(index / 5);
      const col = index % 5;
      
      const agentBox = blessed.box({
        parent: agentContainer,
        label: ` ${this.getAgentEmoji(type)} ${type.toUpperCase()} `,
        top: row * 10 + 1,
        left: col * '20%',
        width: '20%',
        height: 10,
        border: {
          type: 'line'
        },
        style: {
          border: {
            fg: 'gray'
          }
        },
        tags: true
      });

      const progressBar = blessed.progressbar({
        parent: agentBox,
        top: 5,
        left: 1,
        width: '90%',
        height: 1,
        filled: 0,
        style: {
          bar: {
            bg: 'green'
          }
        }
      });

      this.agents.set(type, {
        box: agentBox,
        progressBar,
        agentType: type,
        status: 'idle',
        progress: 0,
        resultsFound: 0
      });

      this.updateAgentDisplay(type, 'idle', 0, 0, '');
    });

    // Results Summary (Bottom Left)
    this.resultsBox = blessed.box({
      label: ' 🏆 Top Results ',
      top: 31,
      left: 0,
      width: '50%',
      height: 10,
      border: {
        type: 'line'
      },
      style: {
        border: {
          fg: 'magenta'
        }
      },
      scrollable: true,
      alwaysScroll: true,
      tags: true,
      content: 'Waiting for results...'
    });

    // Metrics (Bottom Right)
    this.metricsBox = blessed.box({
      label: ' 📈 Live Metrics ',
      top: 31,
      left: '50%',
      width: '50%',
      height: 10,
      border: {
        type: 'line'
      },
      style: {
        border: {
          fg: 'blue'
        }
      },
      tags: true,
      content: 'Metrics will appear here...'
    });

    // Log Box (Very Bottom)
    this.logBox = blessed.box({
      label: ' 📝 Event Log ',
      top: 41,
      left: 0,
      width: '100%',
      height: 8,
      border: {
        type: 'line'
      },
      style: {
        border: {
          fg: 'white'
        }
      },
      scrollable: true,
      alwaysScroll: true,
      tags: true,
      content: ''
    });

    // Add all to screen
    this.screen.append(title);
    this.screen.append(this.orchestrationBox);
    this.screen.append(agentContainer);
    this.screen.append(this.resultsBox);
    this.screen.append(this.metricsBox);
    this.screen.append(this.logBox);

    this.screen.render();
  }

  private getAgentEmoji(type: RagAgentType): string {
    const emojis: Record<RagAgentType, string> = {
      [RagAgentType.ACADEMIC]: '📚',
      [RagAgentType.TECHNICAL]: '💻',
      [RagAgentType.NEWS]: '📰',
      [RagAgentType.PATENT]: '📋',
      [RagAgentType.COMMUNITY]: '👥',
      [RagAgentType.ENTERPRISE]: '🏢',
      [RagAgentType.OPENSOURCE]: '🔓',
      [RagAgentType.RESEARCH]: '🔬',
      [RagAgentType.STARTUP]: '🚀',
      [RagAgentType.BENCHMARK]: '📊'
    };
    return emojis[type] || '🤖';
  }

  private getStatusColor(status: AgentStatus): string {
    const colors: Record<AgentStatus, string> = {
      [AgentStatus.IDLE]: 'gray',
      [AgentStatus.INITIALIZING]: 'yellow',
      [AgentStatus.SEARCHING]: 'cyan',
      [AgentStatus.ANALYZING]: 'blue',
      [AgentStatus.VOTING]: 'magenta',
      [AgentStatus.COMPLETED]: 'green',
      [AgentStatus.FAILED]: 'red'
    };
    return colors[status] || 'white';
  }

  private updateAgentDisplay(
    agentType: string,
    status: string,
    progress: number,
    resultsFound: number,
    currentTask: string
  ): void {
    const agent = this.agents.get(agentType);
    if (!agent) return;

    agent.status = status;
    agent.progress = progress;
    agent.resultsFound = resultsFound;

    const color = this.getStatusColor(status as AgentStatus);
    agent.box.style.border.fg = color;

    const content = `
{${color}-fg}Status: ${status.toUpperCase()}{/}
Task: ${currentTask || 'Waiting...'}
Progress: ${progress}%
Results: ${resultsFound}
    `.trim();

    agent.box.setContent(content);
    agent.progressBar.setProgress(progress);
    
    this.screen.render();
  }

  private addLog(message: string, type: 'info' | 'success' | 'error' | 'warning' = 'info'): void {
    const timestamp = new Date().toLocaleTimeString();
    const colors = {
      info: 'white',
      success: 'green',
      error: 'red',
      warning: 'yellow'
    };
    
    const logEntry = `{${colors[type]}-fg}[${timestamp}] ${message}{/}\n`;
    this.logBox.setContent(this.logBox.getContent() + logEntry);
    this.logBox.setScrollPerc(100);
    this.screen.render();
  }

  private updateOrchestrationStatus(message: string): void {
    const elapsed = Math.floor((Date.now() - this.startTime.getTime()) / 1000);
    const content = `
{cyan-fg}Query:{/} "Latest RAG inventions"
{green-fg}Status:{/} ${message}
{yellow-fg}Elapsed Time:{/} ${elapsed}s
    `.trim();
    
    this.orchestrationBox.setContent(content);
    this.screen.render();
  }

  private updateResults(results: any[]): void {
    if (!results || results.length === 0) {
      this.resultsBox.setContent('No results yet...');
      return;
    }

    const content = results
      .slice(0, 5)
      .map((result, index) => {
        const score = typeof result[1] === 'number' ? result[1].toFixed(2) : result.score || '0.00';
        const title = result[0] || result.title || 'Unknown';
        return `{green-fg}${index + 1}.{/} ${title}\n   {yellow-fg}Score: ${score}{/}`;
      })
      .join('\n');

    this.resultsBox.setContent(content);
    this.screen.render();
  }

  private updateMetrics(metrics: any): void {
    const content = `
{cyan-fg}Active Agents:{/} ${metrics.activeAgents || 0}
{green-fg}Completed:{/} ${metrics.successfulAgents || 0}
{red-fg}Failed:{/} ${metrics.failedAgents || 0}
{yellow-fg}Total Results:{/} ${metrics.totalResults || 0}
{magenta-fg}Avg Relevance:{/} ${metrics.averageRelevance?.toFixed(2) || '0.00'}
{blue-fg}Avg Confidence:{/} ${metrics.averageConfidence?.toFixed(2) || '0.00'}
    `.trim();

    this.metricsBox.setContent(content);
    this.screen.render();
  }

  /**
   * Connect to WebSocket server for live updates
   */
  connectToOrchestrator(wsUrl: string = 'ws://localhost:8080'): void {
    this.addLog(`Connecting to orchestrator at ${wsUrl}...`, 'info');
    
    this.ws = new WebSocket(wsUrl);

    this.ws.on('open', () => {
      this.addLog('Connected to orchestrator!', 'success');
      this.updateOrchestrationStatus('Connected - Waiting for research to start');
    });

    this.ws.on('message', (data: string) => {
      try {
        const message = JSON.parse(data);
        this.handleOrchestratorMessage(message);
      } catch (error: any) {
        this.addLog(`Error parsing message: ${error.message}`, 'error');
      }
    });

    this.ws.on('error', (error: Error) => {
      this.addLog(`WebSocket error: ${error.message}`, 'error');
    });

    this.ws.on('close', () => {
      this.addLog('Disconnected from orchestrator', 'warning');
      this.updateOrchestrationStatus('Disconnected');
    });
  }

  private handleOrchestratorMessage(message: any): void {
    switch (message.type) {
      case 'initial_state':
        this.handleInitialState(message.data);
        break;
      
      case 'agent_update':
        this.handleAgentUpdate(message.data);
        break;
      
      case 'result_found':
        this.handleResultFound(message.data);
        break;
      
      case 'voting_started':
        this.addLog('Voting phase started - agents building consensus', 'info');
        this.updateOrchestrationStatus('Voting and Consensus Building');
        break;
      
      case 'consensus_reached':
        this.handleConsensusReached(message.data);
        break;
      
      case 'error':
        this.addLog(`Error from agent: ${message.data.message}`, 'error');
        break;
      
      default:
        this.addLog(`Unknown message type: ${message.type}`, 'warning');
    }
  }

  private handleInitialState(data: any): void {
    this.updateOrchestrationStatus('Research in Progress');
    
    if (data.agents) {
      data.agents.forEach((agent: any) => {
        const agentType = agent.type;
        this.updateAgentDisplay(
          agentType,
          agent.status,
          agent.progress,
          agent.resultsFound,
          agent.currentTask
        );
      });
    }

    if (data.results && data.results.length > 0) {
      this.addLog(`Loaded ${data.results.length} existing results`, 'info');
    }
  }

  private handleAgentUpdate(state: any): void {
    const agentType = state.type;
    
    this.updateAgentDisplay(
      agentType,
      state.status,
      state.progress,
      state.resultsFound,
      state.currentTask
    );

    // Log significant status changes
    if (state.status === AgentStatus.COMPLETED) {
      this.addLog(`Agent ${agentType} completed with ${state.resultsFound} results`, 'success');
    } else if (state.status === AgentStatus.FAILED) {
      this.addLog(`Agent ${agentType} failed: ${state.errors.join(', ')}`, 'error');
    }

    // Update metrics
    this.updateLiveMetrics();
  }

  private handleResultFound(result: any): void {
    this.addLog(`New result from ${result.agentType}: "${result.title}"`, 'success');
    this.updateLiveMetrics();
  }

  private handleConsensusReached(data: any): void {
    this.addLog('Consensus reached! Top results determined', 'success');
    this.updateOrchestrationStatus('Research Complete - Consensus Achieved');
    
    if (data.topResults) {
      this.updateResults(data.topResults);
    }
  }

  private updateLiveMetrics(): void {
    const activeAgents = Array.from(this.agents.values()).filter(
      a => a.status !== 'idle' && a.status !== 'completed' && a.status !== 'failed'
    ).length;

    const successfulAgents = Array.from(this.agents.values()).filter(
      a => a.status === 'completed'
    ).length;

    const failedAgents = Array.from(this.agents.values()).filter(
      a => a.status === 'failed'
    ).length;

    const totalResults = Array.from(this.agents.values()).reduce(
      (sum, a) => sum + a.resultsFound,
      0
    );

    this.updateMetrics({
      activeAgents,
      successfulAgents,
      failedAgents,
      totalResults,
      averageRelevance: 0.85, // Will be updated with real data
      averageConfidence: 0.78  // Will be updated with real data
    });
  }

  /**
   * Start the monitor
   */
  start(): void {
    this.startTime = new Date();
    this.addLog('Parallel Monitor started', 'success');
    this.updateOrchestrationStatus('Initializing...');
    this.screen.render();
  }
}

// Main execution
async function main() {
  console.clear();
  const monitor = new ParallelMonitor();
  monitor.start();
  
  // Connect to orchestrator after a short delay
  setTimeout(() => {
    monitor.connectToOrchestrator('ws://localhost:8080');
  }, 1000);
}

// Run if executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

export default ParallelMonitor;