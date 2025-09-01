# Error Handling Strategy

## General Approach
- **Error Model:** Typed exceptions with error codes
- **Exception Hierarchy:** BaseError → DomainError → SpecificError
- **Error Propagation:** Bubble to service boundary, convert to API response

## Logging Standards
- **Library:** Winston 3.11.0
- **Format:** JSON structured logging
- **Levels:** error, warn, info, debug, trace
- **Required Context:**
  - Correlation ID: UUID per request
  - Service Context: service name, version
  - User Context: userId (hashed), tenantId

## Error Handling Patterns

### External API Errors
- **Retry Policy:** Exponential backoff, 3 retries max
- **Circuit Breaker:** Open at 50% error rate over 10 requests
- **Timeout Configuration:** 30s for searches, 5s for metadata
- **Error Translation:** Map external errors to internal error codes

### Business Logic Errors
- **Custom Exceptions:** ValidationError, ResourceNotFound, QuotaExceeded
- **User-Facing Errors:** Sanitized messages, no internal details
- **Error Codes:** SWARM-XXXX format (e.g., SWARM-1001)

### Data Consistency
- **Transaction Strategy:** Saga pattern for distributed transactions
- **Compensation Logic:** Reverse operations on failure
- **Idempotency:** Request ID based deduplication
