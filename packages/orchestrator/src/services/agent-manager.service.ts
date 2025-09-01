import { Injectable } from '@nestjs/common';
import {
  BaseService,
  AgentType,
  AgentStatus,
  CacheService,
  MetricsService,
  REDIS_KEYS,
  AgentMetrics,
} from '@research-swarm/core';

export interface AgentRegistration {
  id: string;
  type: AgentType;
  status: AgentStatus;
  capabilities: {
    maxConcurrentQueries: number;
    specializations: string[];
    supportedLanguages: string[];
  };
  lastHeartbeat: Date;
  metrics: AgentMetrics;
}

@Injectable()
export class AgentManagerService extends BaseService {
  private agents = new Map<string, AgentRegistration>();

  constructor(
    private readonly cacheService: CacheService,
    private readonly metricsService: MetricsService,
  ) {
    super('AgentManagerService');
    this.initializeAgents();
  }

  private async initializeAgents(): Promise<void> {
    // Initialize all agent types as available
    const agentTypes = Object.values(AgentType);
    
    for (const type of agentTypes) {
      const agentId = `agent-${type}`;
      const agent: AgentRegistration = {
        id: agentId,
        type,
        status: AgentStatus.IDLE,
        capabilities: {
          maxConcurrentQueries: 10,
          specializations: this.getAgentSpecializations(type),
          supportedLanguages: ['en', 'es', 'fr', 'de'],
        },
        lastHeartbeat: new Date(),
        metrics: {
          totalQueries: 0,
          successfulQueries: 0,
          failedQueries: 0,
          averageProcessingTime: 0,
          lastQueryTime: new Date(),
          uptime: Date.now(),
          accuracy: 1.0,
        },
      };

      this.agents.set(agentId, agent);
      await this.cacheService.setHash(
        `${REDIS_KEYS.AGENT_STATUS}:registry`,
        agentId,
        JSON.stringify(agent),
      );
    }

    this.logInfo(`Initialized ${this.agents.size} agents`);
  }

  private getAgentSpecializations(type: AgentType): string[] {
    const specializations: Record<AgentType, string[]> = {
      [AgentType.ACADEMIC]: ['research papers', 'journals', 'citations', 'peer review'],
      [AgentType.OPEN_SOURCE]: ['github', 'repositories', 'code', 'documentation'],
      [AgentType.PATENT]: ['intellectual property', 'inventions', 'claims', 'prior art'],
      [AgentType.INTERNATIONAL]: ['global research', 'multilingual', 'cross-cultural'],
      [AgentType.CONFERENCE]: ['proceedings', 'presentations', 'workshops', 'symposiums'],
      [AgentType.EDUCATIONAL]: ['courses', 'tutorials', 'textbooks', 'learning resources'],
      [AgentType.STANDARDS]: ['specifications', 'protocols', 'compliance', 'regulations'],
      [AgentType.COMMUNITY]: ['forums', 'discussions', 'q&a', 'user experiences'],
      [AgentType.DATASET]: ['data repositories', 'statistics', 'databases', 'archives'],
      [AgentType.META_ANALYSIS]: ['systematic reviews', 'aggregated studies', 'statistical analysis'],
    };

    return specializations[type] || [];
  }

  async registerAgent(agent: AgentRegistration): Promise<void> {
    this.agents.set(agent.id, agent);
    
    await this.cacheService.setHash(
      `${REDIS_KEYS.AGENT_STATUS}:registry`,
      agent.id,
      JSON.stringify(agent),
    );
    
    await this.cacheService.addToSet(`${REDIS_KEYS.AGENT_STATUS}:active`, agent.id);
    
    this.logInfo(`Agent ${agent.id} registered`);
  }

  async updateAgentStatus(agentId: string, status: AgentStatus): Promise<void> {
    const agent = this.agents.get(agentId);
    
    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }

    agent.status = status;
    agent.lastHeartbeat = new Date();

    await this.cacheService.setHash(
      `${REDIS_KEYS.AGENT_STATUS}:registry`,
      agentId,
      JSON.stringify(agent),
    );

    await this.metricsService.gauge(`agent.${agentId}.status`, this.statusToNumber(status));
  }

  async updateAgentMetrics(agentId: string, metrics: Partial<AgentMetrics>): Promise<void> {
    const agent = this.agents.get(agentId);
    
    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }

    agent.metrics = { ...agent.metrics, ...metrics };

    await this.cacheService.setHash(
      `${REDIS_KEYS.AGENT_STATUS}:registry`,
      agentId,
      JSON.stringify(agent),
    );

    // Update various metrics
    if (metrics.averageProcessingTime !== undefined) {
      await this.metricsService.gauge(
        `agent.${agentId}.avg_processing_time`,
        metrics.averageProcessingTime,
      );
    }
    
    if (metrics.accuracy !== undefined) {
      await this.metricsService.gauge(`agent.${agentId}.accuracy`, metrics.accuracy);
    }
  }

  async getAvailableAgents(types?: AgentType[]): Promise<AgentRegistration[]> {
    const availableAgents: AgentRegistration[] = [];

    for (const agent of this.agents.values()) {
      const isTypeMatch = !types || types.includes(agent.type);
      const isAvailable = agent.status === AgentStatus.IDLE || agent.status === AgentStatus.PROCESSING;
      const isHealthy = await this.isAgentHealthy(agent);

      if (isTypeMatch && isAvailable && isHealthy) {
        availableAgents.push(agent);
      }
    }

    return availableAgents;
  }

  async getAgentLoad(): Promise<Map<AgentType, number>> {
    const load = new Map<AgentType, number>();

    for (const agent of this.agents.values()) {
      const currentLoad = load.get(agent.type) || 0;
      const agentLoad = agent.status === AgentStatus.PROCESSING ? 1 : 0;
      load.set(agent.type, currentLoad + agentLoad);
    }

    return load;
  }

  async selectBestAgents(
    types: AgentType[],
    count: number,
  ): Promise<AgentRegistration[]> {
    const availableAgents = await this.getAvailableAgents(types);

    // Sort by performance metrics
    availableAgents.sort((a, b) => {
      // Prefer idle agents
      if (a.status !== b.status) {
        return a.status === AgentStatus.IDLE ? -1 : 1;
      }

      // Then by accuracy
      if (a.metrics.accuracy !== b.metrics.accuracy) {
        return b.metrics.accuracy - a.metrics.accuracy;
      }

      // Then by average processing time
      return a.metrics.averageProcessingTime - b.metrics.averageProcessingTime;
    });

    return availableAgents.slice(0, count);
  }

  private async isAgentHealthy(agent: AgentRegistration): Promise<boolean> {
    const heartbeatAge = Date.now() - agent.lastHeartbeat.getTime();
    const maxHeartbeatAge = 60000; // 1 minute

    if (heartbeatAge > maxHeartbeatAge) {
      return false;
    }

    if (agent.metrics.failedQueries > agent.metrics.successfulQueries * 0.5) {
      return false;
    }

    return true;
  }

  private statusToNumber(status: AgentStatus): number {
    const statusMap = {
      [AgentStatus.IDLE]: 0,
      [AgentStatus.PROCESSING]: 1,
      [AgentStatus.COMPLETED]: 2,
      [AgentStatus.ERROR]: 3,
      [AgentStatus.TIMEOUT]: 4,
    };

    return statusMap[status] || 0;
  }

  async heartbeat(agentId: string): Promise<void> {
    const agent = this.agents.get(agentId);
    
    if (agent) {
      agent.lastHeartbeat = new Date();
      await this.cacheService.setHash(
        `${REDIS_KEYS.AGENT_STATUS}:registry`,
        agentId,
        JSON.stringify(agent),
      );
    }
  }

  async getAllAgents(): Promise<AgentRegistration[]> {
    return Array.from(this.agents.values());
  }
}