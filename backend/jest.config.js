module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  globalSetup: '<rootDir>/tests/globalSetup.ts',
  setupFiles: ['<rootDir>/tests/setupEnv.ts'],
  setupFilesAfterEnv: ['<rootDir>/tests/setupAfterEnv.ts'],
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts', '!src/seed/run.ts'],
  coverageThreshold: { global: { lines: 80, statements: 80, functions: 80, branches: 70 } },
};