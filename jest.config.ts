import type { Config } from 'jest';

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: [
    'packages/**/src/**/*.(t|j)s',
    '!packages/**/src/**/*.interface.ts',
    '!packages/**/src/**/*.model.ts',
    '!packages/**/src/**/*.dto.ts',
    '!packages/**/src/**/*.module.ts',
    '!packages/**/src/main.ts',
    '!packages/**/src/**/__tests__/**',
    '!packages/**/src/**/__mocks__/**',
  ],
  coverageDirectory: './coverage',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^@core/(.*)$': '<rootDir>/packages/core/src/$1',
    '^@agents/(.*)$': '<rootDir>/packages/agents/$1/src',
    '^@voting/(.*)$': '<rootDir>/packages/voting/src/$1',
    '^@synthesis/(.*)$': '<rootDir>/packages/synthesis/src/$1',
    '^@intelligence/(.*)$': '<rootDir>/packages/intelligence/src/$1',
    '^@orchestrator/(.*)$': '<rootDir>/packages/orchestrator/src/$1',
    '^@query-classifier/(.*)$': '<rootDir>/packages/query-classifier/src/$1',
    '^@api-gateway/(.*)$': '<rootDir>/packages/api-gateway/src/$1',
  },
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
  testTimeout: 30000,
  maxWorkers: '50%',
};

export default config;