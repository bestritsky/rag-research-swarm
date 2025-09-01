# Test Strategy and Standards

## Testing Philosophy
- **Approach:** Test-Driven Development (TDD)
- **Coverage Goals:** 80% minimum, 90% for critical paths
- **Test Pyramid:** 70% unit, 20% integration, 10% E2E

## Test Types and Organization

### Unit Tests
- **Framework:** Jest 29.7.0
- **File Convention:** `*.spec.ts` in same directory
- **Location:** Alongside source files
- **Mocking Library:** Jest mocks, ts-mockito
- **Coverage Requirement:** 80% minimum

**AI Agent Requirements:**
- Generate tests for all public methods
- Cover edge cases and error conditions
- Follow AAA pattern (Arrange, Act, Assert)
- Mock all external dependencies

### Integration Tests
- **Scope:** Service boundaries, database operations
- **Location:** `__tests__/integration/`
- **Test Infrastructure:**
  - **Database:** DynamoDB Local for testing
  - **Message Queue:** ElasticMQ for SQS testing
  - **External APIs:** WireMock for stubbing

### End-to-End Tests
- **Framework:** Supertest 6.3.3
- **Scope:** Complete query flows
- **Environment:** Docker Compose test environment
- **Test Data:** Seed data scripts

## Test Data Management
- **Strategy:** Factory pattern for test data generation
- **Fixtures:** `__fixtures__/` directory
- **Factories:** `@packages/core/testing/factories`
- **Cleanup:** Automatic cleanup after each test

## Continuous Testing
- **CI Integration:** Run on every PR, block merge on failure
- **Performance Tests:** Lighthouse CI for API performance
- **Security Tests:** npm audit, OWASP dependency check
