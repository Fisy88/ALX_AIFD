#!/usr/bin/env node

const { execSync } = require('child_process');

console.log('🧪 PollMaster Test Suite Runner\n');

const testCommands = [
  {
    name: 'Core Logic Tests',
    command: 'npx jest __tests__/poll-validation.test.ts __tests__/vote-calculation.test.ts __tests__/url-generation.test.ts --verbose',
    description: 'Run all working core logic tests'
  },
  {
    name: 'Core Tests with Coverage',
    command: 'npx jest __tests__/poll-validation.test.ts __tests__/vote-calculation.test.ts __tests__/url-generation.test.ts --coverage --verbose',
    description: 'Run tests with coverage report'
  },
  {
    name: 'Watch Mode',
    command: 'npx jest __tests__/poll-validation.test.ts __tests__/vote-calculation.test.ts __tests__/url-generation.test.ts --watch',
    description: 'Run tests in watch mode for development'
  }
];

function runTest(test) {
  console.log(`\n📋 ${test.name}`);
  console.log(`📝 ${test.description}`);
  console.log('─'.repeat(50));
  
  try {
    execSync(test.command, { stdio: 'inherit' });
    console.log(`\n✅ ${test.name} completed successfully!`);
  } catch (error) {
    console.log(`\n❌ ${test.name} failed!`);
    console.log('Error:', error.message);
  }
}

function showMenu() {
  console.log('Available test options:');
  console.log('1. Run Core Logic Tests');
  console.log('2. Run Core Tests with Coverage');
  console.log('3. Run in Watch Mode');
  console.log('4. Run All Options');
  console.log('5. Exit');
}

function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    showMenu();
    console.log('\nUsage: node test-runner.js [option]');
    console.log('Example: node test-runner.js 1');
    return;
  }
  
  const option = parseInt(args[0]);
  
  switch (option) {
    case 1:
      runTest(testCommands[0]);
      break;
    case 2:
      runTest(testCommands[1]);
      break;
    case 3:
      runTest(testCommands[2]);
      break;
    case 4:
      console.log('🚀 Running all test options...\n');
      testCommands.forEach(runTest);
      break;
    case 5:
      console.log('👋 Goodbye!');
      break;
    default:
      console.log('❌ Invalid option. Please choose 1-5.');
      showMenu();
  }
}

main();
