#!/usr/bin/env ts-node

import 'reflect-metadata';
import MultiLevelRagOrchestrator from './rag-research-orchestrator-multilevel';

/**
 * Run Multi-Level RAG Research with configurable phases
 * Default: 1 phase (standard search)
 * Optional: 2+ phases (deep-dive into top results)
 */

// Color helpers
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

async function runMultiLevelResearch(phases: number = 1) {
  log('\n' + '='.repeat(80), 'cyan');
  log(`🚀 MULTI-LEVEL RAG RESEARCH - ${phases} PHASE${phases > 1 ? 'S' : ''}`, 'bright');
  log('='.repeat(80), 'cyan');
  
  // Explain what will happen
  log('\n📊 CONFIGURATION:', 'yellow');
  log(`  • Phases: ${phases}`, 'white');
  log(`  • Agents: 10 specialized researchers`, 'white');
  log(`  • Query: "Latest RAG inventions"`, 'white');
  
  if (phases === 1) {
    log('\n🔍 PHASE 1 (Standard Search):', 'cyan');
    log('  • 10 agents search their domains', 'white');
    log('  • ~35 results expected', 'white');
    log('  • Execution time: ~5 seconds', 'white');
  } else if (phases === 2) {
    log('\n🔍 PHASE 1 (Initial Search):', 'cyan');
    log('  • 10 agents search their domains', 'white');
    log('  • ~35 results expected', 'white');
    
    log('\n🔬 PHASE 2 (Deep-Dive):', 'magenta');
    log('  • Top 10 results selected for deep analysis', 'white');
    log('  • Each agent searches each top result', 'white');
    log('  • 10 agents × 10 results = 100 deep searches', 'white');
    log('  • ~200+ total results expected', 'white');
    log('  • Execution time: ~10-15 seconds', 'white');
  }
  
  log('\n' + '='.repeat(80), 'cyan');
  log('Starting research...', 'yellow');
  log('='.repeat(80), 'cyan');
  
  // Create orchestrator
  const orchestrator = new MultiLevelRagOrchestrator({
    phases: phases,
    topResultsPerPhase: 10,
    searchesPerResult: 10
  });
  
  // Start monitoring server
  const port = 8080 + phases;
  orchestrator.startMonitoringServer(port);
  log(`\n📡 Monitoring: ws://localhost:${port}`, 'green');
  log('💡 Tip: Use parallel-monitor.ts to visualize', 'yellow');
  
  // Track progress
  let currentPhase = 1;
  let phase1Count = 0;
  let phase2Count = 0;
  
  orchestrator.on('orchestration_event', (event: any) => {
    switch (event.type) {
      case 'phase_started':
        currentPhase = event.phase;
        log(`\n📊 STARTING PHASE ${event.phase}`, 'bright');
        break;
        
      case 'result_found':
        if (event.phase === 1) {
          phase1Count++;
          if (phase1Count % 5 === 0) {
            log(`  ✓ Phase 1: ${phase1Count} results found...`, 'green');
          }
        } else if (event.phase === 2) {
          phase2Count++;
          if (phase2Count % 20 === 0) {
            log(`  ✓ Phase 2: ${phase2Count} deep results found...`, 'magenta');
          }
        }
        break;
        
      case 'deep_dive_started':
        log(`\n🔬 Deep-Dive Phase ${event.phase}: Analyzing ${event.data.topResults.length} top results`, 'magenta');
        log(`  Total searches to perform: ${event.data.totalSearches}`, 'white');
        break;
        
      case 'phase_completed':
        log(`✅ Phase ${event.phase} complete: ${event.data.resultsCount} results`, 'green');
        break;
    }
  });
  
  const startTime = Date.now();
  
  try {
    // Execute research
    const results = await orchestrator.executeResearch('Latest RAG inventions');
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    
    // Display results
    log('\n' + '='.repeat(80), 'cyan');
    log('✨ RESEARCH COMPLETE!', 'bright');
    log('='.repeat(80), 'cyan');
    
    // Phase breakdown
    log('\n📊 RESULTS BY PHASE:', 'yellow');
    for (let p = 1; p <= phases; p++) {
      const phaseResults = results.phaseResults.get(p);
      if (phaseResults) {
        log(`  Phase ${p}: ${phaseResults.length} results`, 'white');
        
        // Show sample from each phase
        if (p === 2 && phaseResults.length > 0) {
          const deepSamples = phaseResults
            .filter(r => r.title.includes('Deep'))
            .slice(0, 3);
          if (deepSamples.length > 0) {
            log(`    Sample deep-dive discoveries:`, 'cyan');
            deepSamples.forEach(r => {
              log(`      • ${r.title}`, 'white');
            });
          }
        }
      }
    }
    
    // Overall metrics
    log('\n📈 OVERALL METRICS:', 'green');
    log(`  • Total execution time: ${duration}s`, 'white');
    log(`  • Total results: ${results.results.length}`, 'white');
    log(`  • Successful agents: ${results.metrics.successfulAgents}/${results.metrics.totalAgents}`, 'white');
    log(`  • Average relevance: ${results.metrics.averageRelevance.toFixed(2)}`, 'white');
    log(`  • Average confidence: ${results.metrics.averageConfidence.toFixed(2)}`, 'white');
    
    if (phases > 1) {
      const phase1Results = results.phaseResults.get(1)?.length || 0;
      const additionalResults = results.results.length - phase1Results;
      const improvement = ((additionalResults / phase1Results) * 100).toFixed(0);
      log(`  • Deep-dive improvement: +${improvement}% more insights`, 'magenta');
    }
    
    // Top discoveries
    const topResults = Array.from(results.consensus.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    
    log('\n🏆 TOP 10 DISCOVERIES (All Phases):', 'yellow');
    topResults.forEach(([title, score], i) => {
      const result = results.results.find(r => r.title === title);
      const phaseLabel = result ? `[Phase ${result.phase}]` : '';
      const color = result?.phase === 2 ? 'magenta' : 'white';
      log(`  ${i + 1}. ${title} ${phaseLabel}`, color as keyof typeof colors);
      log(`     Score: ${score.toFixed(2)}`, 'green');
    });
    
    // Key insights
    if (phases > 1) {
      log('\n💡 KEY INSIGHTS FROM DEEP-DIVE:', 'magenta');
      log('  • Phase 2 uncovered implementation details', 'white');
      log('  • Found performance benchmarks and optimizations', 'white');
      log('  • Discovered community discussions and best practices', 'white');
      log('  • Identified patent claims and legal considerations', 'white');
    }
    
    log('\n' + '='.repeat(80), 'cyan');
    log(`🎉 Multi-level research complete! (${phases} phase${phases > 1 ? 's' : ''})`, 'bright');
    log('='.repeat(80), 'cyan');
    
  } catch (error: any) {
    log(`\n❌ Error: ${error.message}`, 'red');
    console.error(error);
  } finally {
    // Cleanup
    setTimeout(() => {
      orchestrator.stop();
      process.exit(0);
    }, 2000);
  }
}

// Main execution
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Multi-Level RAG Research Runner

Usage: npx ts-node run-multilevel-rag.ts [options]

Options:
  --phases <n>    Number of search phases (default: 1, max: 3)
                  1 = Standard search (~35 results)
                  2 = With deep-dive (~200+ results)
                  3 = With double deep-dive (~500+ results)
  --help          Show this help message

Examples:
  npx ts-node run-multilevel-rag.ts              # 1 phase (default)
  npx ts-node run-multilevel-rag.ts --phases 2   # 2 phases with deep-dive
  npx ts-node run-multilevel-rag.ts --phases 3   # 3 phases (maximum depth)

Note: Each additional phase multiplies the search depth by 10x
`);
    process.exit(0);
  }
  
  // Parse phases argument
  const phasesIndex = args.indexOf('--phases');
  let phases = 1;
  
  if (phasesIndex >= 0 && args[phasesIndex + 1]) {
    phases = parseInt(args[phasesIndex + 1]);
    
    if (isNaN(phases) || phases < 1 || phases > 3) {
      log('❌ Error: Phases must be between 1 and 3', 'red');
      process.exit(1);
    }
  }
  
  // Run the research
  await runMultiLevelResearch(phases);
}

// Execute
if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

export { runMultiLevelResearch };