#!/bin/bash

echo "🚀 Starting Research Swarm Development Environment..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
  echo "❌ Docker is not running. Please start Docker Desktop first."
  exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
  echo "📝 Creating .env file from .env.example..."
  cp .env.example .env
fi

# Start Docker services
echo "🐳 Starting Docker services..."
docker-compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 10

# Check Redis
echo "🔍 Checking Redis..."
docker-compose exec -T redis redis-cli ping

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "📦 Installing dependencies..."
  npm install
fi

# Build packages
echo "🔨 Building packages..."
npm run build

# Start the application
echo "✨ Starting Research Swarm application..."
npm run dev

echo "
========================================
✅ Research Swarm is ready!
========================================

📡 API: http://localhost:3000
📊 API Docs: http://localhost:3000/api
🎯 Queue Dashboard: http://localhost:3000/admin/queues
🔧 Health: http://localhost:3000/health

To stop all services, run: ./stop-dev.sh
========================================"