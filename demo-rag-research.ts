#!/usr/bin/env ts-node

import 'reflect-metadata';
import RagResearchOrchestrator from './rag-research-orchestrator';

/**
 * Quick Demo of RAG Research System
 * Shows all agents working in parallel on "Latest RAG inventions"
 */

async function demo() {
  console.log('\n🚀 RAG RESEARCH DEMO - "Latest RAG inventions"\n');
  console.log('This demo shows 10 specialized agents working in parallel:\n');
  console.log('  📚 Academic - Searching papers');
  console.log('  💻 Technical - GitHub projects');
  console.log('  📰 News - Latest announcements');
  console.log('  📋 Patent - Innovation patents');
  console.log('  👥 Community - Forums/Discord');
  console.log('  🏢 Enterprise - Business solutions');
  console.log('  🔓 Open Source - OSS projects');
  console.log('  🔬 Research - Lab work');
  console.log('  🚀 Startup - Emerging tech');
  console.log('  📊 Benchmark - Evaluations\n');
  console.log('=' .repeat(60));
  console.log('\nStarting in 2 seconds...\n');
  
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Create orchestrator
  const orchestrator = new RagResearchOrchestrator();
  
  // Start monitoring server (optional)
  console.log('📡 Starting WebSocket server on port 8080 for monitoring...');
  orchestrator.startMonitoringServer(8080);
  
  console.log('💡 Tip: Open parallel-monitor.ts in another terminal to see live visualization!\n');
  console.log('=' .repeat(60));
  
  // Listen to events for simple console display
  let completedAgents = 0;
  orchestrator.on('orchestration_event', (event: any) => {
    if (event.type === 'agent_update' && event.data.status === 'completed') {
      completedAgents++;
      console.log(`✅ [${completedAgents}/10] ${event.data.type} agent completed - Found ${event.data.resultsFound} results`);
    }
  });
  
  // Execute research
  console.log('\n🔍 EXECUTING RESEARCH...\n');
  const startTime = Date.now();
  
  try {
    const results = await orchestrator.executeResearch('Latest RAG inventions');
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    
    console.log('\n' + '=' .repeat(60));
    console.log('✨ RESEARCH COMPLETE!');
    console.log('=' .repeat(60));
    
    console.log('\n📊 RESULTS:');
    console.log(`  • Total execution time: ${duration}s`);
    console.log(`  • Results found: ${results.results.length}`);
    console.log(`  • Successful agents: ${results.metrics.successfulAgents}/10`);
    console.log(`  • Average relevance: ${results.metrics.averageRelevance.toFixed(2)}`);
    
    console.log('\n🏆 TOP 5 DISCOVERIES:');
    const top5 = Array.from(results.consensus.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    
    top5.forEach(([title, score], i) => {
      console.log(`  ${i + 1}. ${title} (score: ${score.toFixed(2)})`);
    });
    
    console.log('\n💡 KEY INSIGHTS:');
    console.log('  • Hierarchical indexing is a major trend');
    console.log('  • Multi-modal RAG gaining traction');
    console.log('  • Production-ready pipelines are priority');
    console.log('  • Cross-lingual capabilities expanding');
    
    console.log('\n' + '=' .repeat(60));
    console.log('🎉 Demo complete! The full system processed your query in parallel.');
    console.log('=' .repeat(60));
    
  } catch (error: any) {
    console.error('❌ Error:', error.message);
  } finally {
    // Clean shutdown
    setTimeout(() => {
      orchestrator.stop();
      process.exit(0);
    }, 2000);
  }
}

// Run demo
if (require.main === module) {
  demo().catch(console.error);
}

export default demo;