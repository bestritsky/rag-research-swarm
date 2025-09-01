#!/bin/bash

# RAG Research Swarm - Quick Start Script
# This script launches the complete RAG research system with monitoring

echo "🚀 RAG Research Swarm - Parallel Execution System"
echo "================================================="
echo ""

# Check if dependencies are installed
if ! npm list blessed ws uuid > /dev/null 2>&1; then
    echo "📦 Installing dependencies..."
    npm install blessed ws uuid
fi

# Function to open terminal
open_terminal() {
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        if command -v gnome-terminal &> /dev/null; then
            gnome-terminal -- bash -c "npx ts-node parallel-monitor.ts; exec bash"
        elif command -v konsole &> /dev/null; then
            konsole -e "npx ts-node parallel-monitor.ts"
        elif command -v xterm &> /dev/null; then
            xterm -e "npx ts-node parallel-monitor.ts" &
        else
            echo "⚠️  Could not find terminal emulator. Please run manually:"
            echo "   npx ts-node parallel-monitor.ts"
        fi
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        # Mac OS
        osascript -e 'tell app "Terminal" to do script "cd '$(pwd)' && npx ts-node parallel-monitor.ts"'
    elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "cygwin" ]] || [[ "$OSTYPE" == "win32" ]]; then
        # Windows
        start cmd /k "npx ts-node parallel-monitor.ts"
    else
        echo "⚠️  Unknown OS. Please run monitor manually:"
        echo "   npx ts-node parallel-monitor.ts"
    fi
}

# Menu
echo "Choose monitoring option:"
echo "1. Terminal Dashboard (Recommended)"
echo "2. Web Dashboard"
echo "3. Both Terminal and Web"
echo "4. No monitoring (console only)"
echo ""
read -p "Enter choice (1-4): " choice

case $choice in
    1)
        echo "📺 Starting Terminal Monitor..."
        open_terminal
        sleep 2
        echo "🚀 Starting RAG Research Orchestrator..."
        npx ts-node run-rag-research.ts
        ;;
    2)
        echo "🌐 Starting Web Dashboard..."
        # Start simple HTTP server for HTML dashboard
        python3 -m http.server 8081 > /dev/null 2>&1 &
        SERVER_PID=$!
        echo "Web dashboard available at: http://localhost:8081/rag-monitor-dashboard.html"
        
        # Open browser
        if [[ "$OSTYPE" == "linux-gnu"* ]]; then
            xdg-open "http://localhost:8081/rag-monitor-dashboard.html" 2>/dev/null
        elif [[ "$OSTYPE" == "darwin"* ]]; then
            open "http://localhost:8081/rag-monitor-dashboard.html"
        elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "cygwin" ]] || [[ "$OSTYPE" == "win32" ]]; then
            start "http://localhost:8081/rag-monitor-dashboard.html"
        fi
        
        sleep 2
        echo "🚀 Starting RAG Research Orchestrator..."
        npx ts-node run-rag-research.ts
        
        # Clean up server
        kill $SERVER_PID 2>/dev/null
        ;;
    3)
        echo "📺 Starting Terminal Monitor..."
        open_terminal
        
        echo "🌐 Starting Web Dashboard..."
        python3 -m http.server 8081 > /dev/null 2>&1 &
        SERVER_PID=$!
        echo "Web dashboard available at: http://localhost:8081/rag-monitor-dashboard.html"
        
        # Open browser
        if [[ "$OSTYPE" == "linux-gnu"* ]]; then
            xdg-open "http://localhost:8081/rag-monitor-dashboard.html" 2>/dev/null
        elif [[ "$OSTYPE" == "darwin"* ]]; then
            open "http://localhost:8081/rag-monitor-dashboard.html"
        elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "cygwin" ]] || [[ "$OSTYPE" == "win32" ]]; then
            start "http://localhost:8081/rag-monitor-dashboard.html"
        fi
        
        sleep 3
        echo "🚀 Starting RAG Research Orchestrator..."
        npx ts-node run-rag-research.ts
        
        # Clean up server
        kill $SERVER_PID 2>/dev/null
        ;;
    4)
        echo "🚀 Starting RAG Research Orchestrator (no monitoring)..."
        npx ts-node run-rag-research.ts
        ;;
    *)
        echo "Invalid choice. Starting with terminal monitor..."
        open_terminal
        sleep 2
        npx ts-node run-rag-research.ts
        ;;
esac

echo ""
echo "✅ Research complete!"