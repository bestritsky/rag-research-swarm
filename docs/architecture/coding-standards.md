# Coding Standards

## Core Standards
- **Languages & Runtimes:** TypeScript 5.3.3, Node.js 20.11.0
- **Style & Linting:** ESLint with Airbnb config, Prettier
- **Test Organization:** `*.spec.ts` alongside source files

## Naming Conventions
| Element | Convention | Example |
|---------|------------|---------|
| Classes | PascalCase | `QueryClassifier` |
| Interfaces | PascalCase with I prefix | `IAgentResult` |
| Functions | camelCase | `processQuery` |
| Constants | UPPER_SNAKE_CASE | `MAX_RETRIES` |

## Critical Rules
- **No Console Logging:** Use Winston logger service only
- **API Response Wrapper:** All responses use `ApiResponse<T>` type
- **Repository Pattern:** Database access only through repository classes
- **Environment Variables:** Access only through config service
- **Error Handling:** Never swallow errors silently
- **Async/Await:** No raw promises, always use async/await
