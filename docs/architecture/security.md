# Security

## Input Validation
- **Validation Library:** class-validator 0.14.0
- **Validation Location:** Controller layer before processing
- **Required Rules:**
  - All external inputs MUST be validated
  - Validation at API boundary before processing
  - Whitelist approach preferred over blacklist

## Authentication & Authorization
- **Auth Method:** JWT with refresh tokens
- **Session Management:** Redis session store
- **Required Patterns:**
  - Bearer token in Authorization header
  - Role-based access control (RBAC)

## Secrets Management
- **Development:** .env files with dotenv
- **Production:** AWS Secrets Manager
- **Code Requirements:**
  - NEVER hardcode secrets
  - Access via configuration service only
  - No secrets in logs or error messages

## API Security
- **Rate Limiting:** 100 requests per minute per user
- **CORS Policy:** Whitelist specific origins
- **Security Headers:** Helmet.js defaults
- **HTTPS Enforcement:** TLS 1.2+ only

## Data Protection
- **Encryption at Rest:** AWS DynamoDB encryption
- **Encryption in Transit:** TLS for all connections
- **PII Handling:** Hash user IDs, no PII in logs
- **Logging Restrictions:** No passwords, tokens, or keys

## Dependency Security
- **Scanning Tool:** npm audit, Snyk
- **Update Policy:** Weekly security updates
- **Approval Process:** Security review for new dependencies

## Security Testing
- **SAST Tool:** SonarQube
- **DAST Tool:** OWASP ZAP
- **Penetration Testing:** Quarterly third-party assessment
