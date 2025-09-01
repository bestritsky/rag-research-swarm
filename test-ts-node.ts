import 'reflect-metadata';

console.log('✅ ts-node is working!');
console.log('📍 Node version:', process.version);
console.log('📍 Working directory:', process.cwd());

// Test async/await
async function testAsync() {
  await new Promise(resolve => setTimeout(resolve, 100));
  return 'Async works!';
}

// Test imports
import * as path from 'path';
console.log('📍 Path module loaded:', typeof path.join);

// Test TypeScript features
interface TestInterface {
  message: string;
  value: number;
}

const testObj: TestInterface = {
  message: 'TypeScript types work!',
  value: 42
};

console.log('📍 TypeScript:', testObj.message);

// Run async test
testAsync().then(result => {
  console.log('📍 Async:', result);
  console.log('\n🎉 All tests passed! ts-node is configured correctly.');
  process.exit(0);
}).catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});