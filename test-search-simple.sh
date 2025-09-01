#!/bin/bash

# Simple Research Swarm Search Testing Script
# Tests the search functionality using curl commands

API_URL="http://localhost:3000"
QUERY_ID=""

echo "🔬 Research Swarm Search Functionality Test"
echo "==========================================="
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test 1: Health Check
echo -e "${YELLOW}Test 1: Health Check${NC}"
echo "Testing if API is running..."
HEALTH_RESPONSE=$(curl -s -X GET "$API_URL/api/health")
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ API is responding${NC}"
    echo "Response: $HEALTH_RESPONSE"
else
    echo -e "${RED}❌ API is not responding${NC}"
    echo "Make sure the server is running with: npm run start:dev"
    exit 1
fi
echo ""

# Test 2: Submit a Research Query (without auth for simplicity)
echo -e "${YELLOW}Test 2: Submit Research Query${NC}"
echo "Submitting a test research query..."

QUERY_JSON='{
  "query": "What are the latest advancements in quantum computing algorithms?",
  "options": {
    "depth": "comprehensive",
    "sources": ["academic", "technical", "news"],
    "maxResults": 20,
    "timeRange": "6months"
  }
}'

echo "Query: What are the latest advancements in quantum computing algorithms?"
echo ""

SUBMIT_RESPONSE=$(curl -s -X POST "$API_URL/api/research/query" \
  -H "Content-Type: application/json" \
  -d "$QUERY_JSON")

if echo "$SUBMIT_RESPONSE" | grep -q "id"; then
    QUERY_ID=$(echo "$SUBMIT_RESPONSE" | grep -o '"id":"[^"]*' | grep -o '[^"]*$')
    echo -e "${GREEN}✅ Query submitted successfully${NC}"
    echo "Query ID: $QUERY_ID"
    echo "Full Response: $SUBMIT_RESPONSE"
else
    echo -e "${YELLOW}⚠️  Query submission may require authentication${NC}"
    echo "Response: $SUBMIT_RESPONSE"
    echo ""
    echo "Trying with a mock auth token..."
    
    # Try with a mock bearer token
    SUBMIT_RESPONSE=$(curl -s -X POST "$API_URL/api/research/query" \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer mock-token-for-testing" \
      -d "$QUERY_JSON")
    
    if echo "$SUBMIT_RESPONSE" | grep -q "id"; then
        QUERY_ID=$(echo "$SUBMIT_RESPONSE" | grep -o '"id":"[^"]*' | grep -o '[^"]*$')
        echo -e "${GREEN}✅ Query submitted with mock auth${NC}"
        echo "Query ID: $QUERY_ID"
    else
        echo -e "${YELLOW}Authentication required or endpoint not implemented${NC}"
    fi
fi
echo ""

# Test 3: Get Query Results
if [ ! -z "$QUERY_ID" ]; then
    echo -e "${YELLOW}Test 3: Get Query Results${NC}"
    echo "Checking status of query: $QUERY_ID"
    echo "Polling for results (max 30 seconds)..."
    
    for i in {1..10}; do
        echo "Attempt $i/10..."
        RESULT_RESPONSE=$(curl -s -X GET "$API_URL/api/research/query/$QUERY_ID")
        
        if echo "$RESULT_RESPONSE" | grep -q "completed"; then
            echo -e "${GREEN}✅ Query completed!${NC}"
            echo "Results: $RESULT_RESPONSE"
            break
        elif echo "$RESULT_RESPONSE" | grep -q "processing"; then
            echo "Status: Still processing..."
            sleep 3
        else
            echo "Response: $RESULT_RESPONSE"
            break
        fi
    done
    echo ""
fi

# Test 4: Alternative - Direct Search Endpoint
echo -e "${YELLOW}Test 4: Alternative Search Endpoints${NC}"
echo "Testing various possible search endpoints..."

# Try different possible endpoints
ENDPOINTS=(
    "/api/search"
    "/api/research"
    "/api/query"
    "/search"
    "/research"
)

for endpoint in "${ENDPOINTS[@]}"; do
    echo "Testing $endpoint..."
    RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "$API_URL$endpoint")
    if [ "$RESPONSE" != "404" ] && [ "$RESPONSE" != "000" ]; then
        echo -e "${GREEN}✅ Found endpoint: $endpoint (HTTP $RESPONSE)${NC}"
        
        # Try to get more info
        FULL_RESPONSE=$(curl -s -X GET "$API_URL$endpoint")
        echo "Response: $FULL_RESPONSE"
    fi
done
echo ""

# Test 5: Check Swagger/OpenAPI Documentation
echo -e "${YELLOW}Test 5: API Documentation${NC}"
echo "Checking for API documentation..."

SWAGGER_RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "$API_URL/api")
if [ "$SWAGGER_RESPONSE" == "200" ] || [ "$SWAGGER_RESPONSE" == "301" ] || [ "$SWAGGER_RESPONSE" == "302" ]; then
    echo -e "${GREEN}✅ Swagger documentation available at: $API_URL/api${NC}"
    echo "You can browse the API documentation in your browser"
else
    echo -e "${YELLOW}Swagger documentation not found${NC}"
fi
echo ""

# Summary
echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}Summary:${NC}"
echo -e "${BLUE}=========================================${NC}"
echo ""
echo "To test the search functionality:"
echo ""
echo "1. Using curl:"
echo "   curl -X POST $API_URL/api/research/query \\"
echo "     -H 'Content-Type: application/json' \\"
echo "     -d '{\"query\": \"Your research question here\"}'"
echo ""
echo "2. Using the TypeScript test script:"
echo "   npx ts-node test-research-swarm.ts"
echo ""
echo "3. Using Swagger UI (if available):"
echo "   Open $API_URL/api in your browser"
echo ""
echo "4. Using Postman:"
echo "   - Import the API at $API_URL/api-json"
echo "   - Test the endpoints interactively"
echo ""
echo "Note: If authentication is required, you may need to:"
echo "  1. Register a user at POST /api/auth/register"
echo "  2. Login at POST /api/auth/login to get a token"
echo "  3. Include the token in headers: Authorization: Bearer <token>"