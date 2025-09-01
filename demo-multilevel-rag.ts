#!/usr/bin/env ts-node

import 'reflect-metadata';
import MultiLevelRagOrchestrator from './rag-research-orchestrator-multilevel';

/**
 * Demo of Multi-Level RAG Research System
 * Shows the difference between 1-phase and 2-phase searching
 */

async function runDemo(phases: number = 1) {
  console.log('\n' + '='.repeat(80));
  console.log(`🚀 MULTI-LEVEL RAG RESEARCH DEMO - ${phases} PHASE${phases > 1 ? 'S' : ''}`);
  console.log('='.repeat(80));
  
  if (phases === 1) {
    console.log('\n📊 PHASE 1 ONLY (Standard Search):');
    console.log('  • 10 agents perform initial searches');
    console.log('  • Each agent searches their specialized domain');
    console.log('  • Results are aggregated and consensus built');
    console.log('  • Total searches: ~10 (one per agent)');
  } else if (phases === 2) {
    console.log('\n📊 TWO-PHASE SEARCH (With Deep-Dive):');
    console.log('  PHASE 1: Initial broad search (10 agents)');
    console.log('  PHASE 2: Deep-dive into top 10 results');
    console.log('    • Each agent searches each top result');
    console.log('    • 10 agents × 10 top results = 100 deep searches');
    console.log('  • Total searches: ~110 (10 initial + 100 deep-dive)');
  }
  
  console.log('\n🔍 Query: "Latest RAG inventions"');
  console.log('=' .repeat(80));
  
  // Create orchestrator with specified phases
  const orchestrator = new MultiLevelRagOrchestrator({
    phases: phases,
    topResultsPerPhase: 10,
    searchesPerResult: 10,
    parallelLimit: 10
  });
  
  // Optional: Start monitoring server
  orchestrator.startMonitoringServer(8080 + phases);
  console.log(`\n📡 Monitoring available on ws://localhost:${8080 + phases}`);
  
  // Track progress
  let phase1Results = 0;
  let phase2Searches = 0;
  
  orchestrator.on('orchestration_event', (event: any) => {
    if (event.type === 'result_found' && event.phase === 1) {
      phase1Results++;
    } else if (event.type === 'agent_update' && event.phase === 2 && event.data.status === 'deep_diving') {
      phase2Searches++;
      if (phase2Searches % 10 === 0) {
        console.log(`    📊 Phase 2 Progress: ${phase2Searches} deep searches completed...`);
      }
    }
  });
  
  const startTime = Date.now();
  
  try {
    const results = await orchestrator.executeResearch('Latest RAG inventions');
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    
    console.log('\n' + '='.repeat(80));
    console.log('✨ RESEARCH COMPLETE!');
    console.log('='.repeat(80));
    
    // Display results by phase
    if (phases === 1) {
      console.log('\n📊 PHASE 1 RESULTS:');
      console.log(`  • Total results: ${results.results.length}`);
      console.log(`  • Execution time: ${duration}s`);
      console.log(`  • Average relevance: ${results.metrics.averageRelevance.toFixed(2)}`);
    } else {
      console.log('\n📊 RESULTS BY PHASE:');
      results.metrics.resultsByPhase.forEach((p: any) => {
        console.log(`  • Phase ${p.phase}: ${p.count} results`);
      });
      console.log(`  • Total results: ${results.results.length}`);
      console.log(`  • Execution time: ${duration}s`);
      console.log(`  • Deep-dive benefit: ${
        ((results.results.length - (results.phaseResults.get(1)?.length || 0)) / 
         (results.phaseResults.get(1)?.length || 1) * 100).toFixed(0)
      }% more results from deep-dive`);
    }
    
    // Top discoveries
    const topResults = Array.from(results.consensus.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    
    console.log('\n🏆 TOP 5 DISCOVERIES:');
    topResults.forEach(([title, score], i) => {
      const result = results.results.find(r => r.title === title);
      const phaseLabel = result ? `(Phase ${result.phase})` : '';
      console.log(`  ${i + 1}. ${title} ${phaseLabel}`);
      console.log(`     Score: ${score.toFixed(2)}`);
    });
    
    // Show phase 2 unique insights if applicable
    if (phases > 1) {
      const phase2Results = results.phaseResults.get(2) || [];
      const uniquePhase2 = phase2Results
        .filter(r => r.title.includes('Deep'))
        .slice(0, 3);
      
      if (uniquePhase2.length > 0) {
        console.log('\n💡 UNIQUE PHASE 2 INSIGHTS (Deep-Dive Only):');
        uniquePhase2.forEach((result, i) => {
          console.log(`  ${i + 1}. ${result.title}`);
          console.log(`     Parent: ${result.parentQuery}`);
        });
      }
    }
    
    console.log('\n' + '='.repeat(80));
    
  } catch (error: any) {
    console.error('❌ Error:', error.message);
  } finally {
    setTimeout(() => {
      orchestrator.stop();
    }, 1000);
  }
}

/**
 * Compare 1-phase vs 2-phase searching
 */
async function comparePhases() {
  console.log('\n' + '🔬'.repeat(40));
  console.log('🔬 COMPARING 1-PHASE VS 2-PHASE RAG RESEARCH 🔬');
  console.log('🔬'.repeat(40));
  
  // Run 1-phase search
  console.log('\n📊 RUNNING 1-PHASE SEARCH...');
  await runDemo(1);
  
  // Wait a bit
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Run 2-phase search
  console.log('\n📊 RUNNING 2-PHASE SEARCH...');
  await runDemo(2);
  
  console.log('\n' + '='.repeat(80));
  console.log('🎯 COMPARISON COMPLETE!');
  console.log('='.repeat(80));
  console.log('\n📈 KEY DIFFERENCES:');
  console.log('  • 1-Phase: Faster, broader coverage, ~35 results');
  console.log('  • 2-Phase: Deeper insights, ~135+ results, 10x more searches');
  console.log('  • 2-Phase finds detailed sub-topics and implementation details');
  console.log('  • 2-Phase takes ~2x longer but provides ~4x more insights');
  console.log('\n💡 Use 1-phase for quick overview, 2-phase for comprehensive research');
}

// Main execution
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Multi-Level RAG Research Demo

Usage: npx ts-node demo-multilevel-rag.ts [options]

Options:
  --phases <n>    Number of search phases (default: 1, max: 3)
  --compare       Compare 1-phase vs 2-phase searching
  --help          Show this help message

Examples:
  npx ts-node demo-multilevel-rag.ts              # 1-phase search (default)
  npx ts-node demo-multilevel-rag.ts --phases 2   # 2-phase deep-dive search
  npx ts-node demo-multilevel-rag.ts --compare    # Compare both approaches
`);
    process.exit(0);
  }
  
  if (args.includes('--compare')) {
    await comparePhases();
  } else {
    const phasesIndex = args.indexOf('--phases');
    const phases = phasesIndex >= 0 ? parseInt(args[phasesIndex + 1]) || 1 : 1;
    
    if (phases < 1 || phases > 3) {
      console.error('❌ Phases must be between 1 and 3');
      process.exit(1);
    }
    
    await runDemo(phases);
  }
  
  process.exit(0);
}

// Run if executed directly
if (require.main === module) {
  main().catch(console.error);
}

export { runDemo, comparePhases };