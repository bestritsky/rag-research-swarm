#!/usr/bin/env ts-node

import 'reflect-metadata';
import { spawn } from 'child_process';
import * as path from 'path';
import RagResearchOrchestrator from './rag-research-orchestrator';

/**
 * Main Execution Runner for RAG Research
 * Run with: npx ts-node run-rag-research.ts
 */

// Color output helpers
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m'
};

function log(message: string, color: keyof typeof colors = 'white'): void {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logBanner(): void {
  console.clear();
  log('═'.repeat(80), 'cyan');
  log('', 'cyan');
  log('   🚀 RAG RESEARCH SWARM - PARALLEL EXECUTION SYSTEM 🚀', 'bright');
  log('', 'cyan');
  log('   Query: "Latest RAG inventions"', 'yellow');
  log('   Agents: 10 Specialized Researchers', 'green');
  log('   Mode: Full Parallel Execution with Live Monitoring', 'magenta');
  log('', 'cyan');
  log('═'.repeat(80), 'cyan');
  log('', 'white');
}

async function startMonitor(): Promise<any> {
  return new Promise((resolve, reject) => {
    log('📺 Starting Terminal Monitor Dashboard...', 'cyan');
    
    const monitorProcess = spawn('npx', ['ts-node', 'parallel-monitor.ts'], {
      cwd: __dirname,
      stdio: 'inherit',
      shell: true
    });

    monitorProcess.on('error', (error) => {
      log(`❌ Failed to start monitor: ${error.message}`, 'red');
      reject(error);
    });

    // Give monitor time to initialize
    setTimeout(() => {
      log('✅ Monitor started in separate terminal', 'green');
      resolve(monitorProcess);
    }, 2000);

    return monitorProcess;
  });
}

async function runResearch(): Promise<void> {
  logBanner();
  
  // Start the orchestrator
  log('🎼 Initializing RAG Research Orchestrator...', 'cyan');
  const orchestrator = new RagResearchOrchestrator();
  
  // Start WebSocket monitoring server
  log('📡 Starting WebSocket monitoring server on port 8080...', 'cyan');
  orchestrator.startMonitoringServer(8080);
  
  // Show connection instructions
  log('\n' + '='.repeat(60), 'yellow');
  log('📺 MONITORING OPTIONS:', 'bright');
  log('='.repeat(60), 'yellow');
  log('', 'white');
  log('1. Terminal Dashboard (Recommended):', 'green');
  log('   Open a new terminal and run:', 'white');
  log('   npx ts-node parallel-monitor.ts', 'cyan');
  log('', 'white');
  log('2. Web Dashboard:', 'green');
  log('   Open in browser:', 'white');
  log('   http://localhost:8081', 'cyan');
  log('', 'white');
  log('3. Raw WebSocket:', 'green');
  log('   Connect to:', 'white');
  log('   ws://localhost:8080', 'cyan');
  log('', 'white');
  log('='.repeat(60), 'yellow');
  
  // Wait a moment for user to see instructions
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // Execute the research
  log('\n🚀 Starting RAG Research: "Latest RAG inventions"', 'bright');
  log('='.repeat(60), 'cyan');
  
  // Listen to orchestration events for console output
  orchestrator.on('orchestration_event', (event: any) => {
    switch (event.type) {
      case 'agent_update':
        if (event.data.status === 'completed') {
          log(`✅ ${event.data.type} agent completed - Found ${event.data.resultsFound} results`, 'green');
        } else if (event.data.status === 'failed') {
          log(`❌ ${event.data.type} agent failed`, 'red');
        } else if (event.data.status === 'searching') {
          log(`🔍 ${event.data.type} agent searching...`, 'cyan');
        }
        break;
      
      case 'result_found':
        log(`💡 New discovery: "${event.data.title}" (relevance: ${event.data.relevance.toFixed(2)})`, 'yellow');
        break;
      
      case 'voting_started':
        log('\n🗳️ Voting phase started - Building consensus...', 'magenta');
        break;
      
      case 'consensus_reached':
        log('🎯 Consensus achieved!', 'green');
        break;
    }
  });
  
  try {
    // Run the research
    const startTime = Date.now();
    const results = await orchestrator.executeResearch('Latest RAG inventions');
    const endTime = Date.now();
    const totalTime = ((endTime - startTime) / 1000).toFixed(2);
    
    // Display final results
    log('\n' + '='.repeat(80), 'cyan');
    log('📊 RESEARCH COMPLETE', 'bright');
    log('='.repeat(80), 'cyan');
    
    log('\n🏆 TOP DISCOVERIES:', 'yellow');
    const topResults = Array.from(results.consensus.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    
    topResults.forEach(([title, score], index) => {
      const barLength = Math.min(20, Math.max(0, Math.floor(score * 2)));
      const bar = '█'.repeat(barLength) + '░'.repeat(Math.max(0, 20 - barLength));
      log(`  ${index + 1}. ${title}`, 'white');
      log(`     ${bar} Score: ${score.toFixed(2)}`, 'green');
    });
    
    log('\n📈 EXECUTION METRICS:', 'cyan');
    log(`  Total Execution Time: ${totalTime}s`, 'white');
    log(`  Total Results Found: ${results.results.length}`, 'white');
    log(`  Successful Agents: ${results.metrics.successfulAgents}/${results.metrics.totalAgents}`, 'white');
    log(`  Average Relevance: ${results.metrics.averageRelevance.toFixed(2)}`, 'white');
    log(`  Average Confidence: ${results.metrics.averageConfidence.toFixed(2)}`, 'white');
    
    // Display summary
    log('\n📝 RESEARCH SUMMARY:', 'magenta');
    console.log(results.summary);
    
    log('\n' + '='.repeat(80), 'cyan');
    log('✨ Research complete! Monitor will continue running. Press Ctrl+C to exit.', 'green');
    log('='.repeat(80), 'cyan');
    
    // Keep server running for monitoring but allow clean exit
    setTimeout(() => {
      log('\n👋 Auto-closing after 30 seconds. Press Ctrl+C to exit sooner.', 'yellow');
      orchestrator.stop();
      process.exit(0);
    }, 30000);
    
  } catch (error: any) {
    log(`\n❌ Research failed: ${error.message}`, 'red');
    console.error(error);
    orchestrator.stop();
    process.exit(1);
  }
}

// Handle process termination
process.on('SIGINT', () => {
  log('\n\n👋 Shutting down gracefully...', 'yellow');
  process.exit(0);
});

process.on('uncaughtException', (error) => {
  log(`\n❌ Uncaught exception: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
});

// Main execution
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
RAG Research Orchestrator - Parallel Execution System

Usage: npx ts-node run-rag-research.ts [options]

Options:
  --monitor     Open terminal monitor automatically
  --web         Open web dashboard in browser
  --verbose     Show detailed agent logs
  --help        Show this help message

Examples:
  npx ts-node run-rag-research.ts
  npx ts-node run-rag-research.ts --monitor
  npx ts-node run-rag-research.ts --web --verbose
`);
    process.exit(0);
  }
  
  // Run the research
  await runResearch();
}

// Execute
if (require.main === module) {
  main().catch(error => {
    log(`Fatal error: ${error.message}`, 'red');
    console.error(error);
    process.exit(1);
  });
}

export { runResearch };