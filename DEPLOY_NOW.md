# 🚀 DEPLOY RESEARCH SWARM - COMPLETE GUIDE

## ⚡ Quick Deploy (5 minutes)

### Step 1: Start Docker Desktop
1. **Open Docker Desktop** from your Windows Start Menu
2. Wait for it to show "Docker Desktop is running" (green icon in system tray)
3. Verify by opening Command Prompt and running:
   ```cmd
   docker --version
   ```

### Step 2: Deploy with One Command
Once Docker is running, double-click these files in order:

1. **`deploy-docker.bat`** - Starts all Docker services
2. **`start-app.bat`** - Builds and starts the application

That's it! Your Research Swarm will be running at http://localhost:3000

---

## 📊 Manual Deployment (if scripts don't work)

### 1. Start Docker Services
```cmd
# Start each service
docker-compose up -d redis
docker-compose up -d postgres
docker-compose up -d localstack
docker-compose up -d elasticmq
docker-compose up -d dynamodb-local

# Or start all at once
docker-compose up -d
```

### 2. Install Dependencies
```cmd
npm install --legacy-peer-deps --force
```

### 3. Build TypeScript Packages
```cmd
npm run build
```

### 4. Start the Application
```cmd
npm run dev
```

---

## ✅ Verify Deployment

### Check Docker Services
```cmd
docker-compose ps
```

You should see 5 containers running:
- research-swarm-redis
- research-swarm-postgres
- research-swarm-localstack
- research-swarm-elasticmq
- research-swarm-dynamodb

### Check Application
Open your browser and visit:
- **API**: http://localhost:3000
- **Health Check**: http://localhost:3000/health
- **API Docs**: http://localhost:3000/api

---

## 🧪 Test the System

### 1. Register a User
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"test\",\"password\":\"test123\",\"email\":\"test@example.com\"}"
```

### 2. Submit a Research Query
```bash
curl -X POST http://localhost:3000/research/query \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d "{\"query\":\"What are microservices best practices?\"}"
```

---

## 🔧 Troubleshooting

### Docker Issues
| Problem | Solution |
|---------|----------|
| "Docker daemon not running" | Start Docker Desktop from Start Menu |
| "Port already in use" | Stop conflicting services or change ports in docker-compose.yml |
| "Permission denied" | Run Command Prompt as Administrator |

### Application Issues
| Problem | Solution |
|---------|----------|
| "Cannot find module" | Run `npm install --force` |
| "TypeScript errors" | Run `npm run build` |
| "Port 3000 in use" | Change PORT in .env file |

### Quick Reset
```cmd
# Stop everything
docker-compose down -v
# Clean install
rmdir /s /q node_modules
npm install --force
npm run build
# Restart
docker-compose up -d
npm run dev
```

---

## 🎉 Success Indicators

You'll know it's working when:
1. ✅ Docker Desktop shows 5 running containers
2. ✅ http://localhost:3000/health returns `{"status":"healthy"}`
3. ✅ You can see the Swagger docs at http://localhost:3000/api
4. ✅ Console shows "Research Swarm API Gateway is running"

---

## 📱 What's Running

| Service | Port | Purpose |
|---------|------|---------|
| API Gateway | 3000 | Main REST API |
| Redis | 6379 | Caching & Queues |
| PostgreSQL | 5432 | Database |
| LocalStack | 4566 | AWS Services |
| ElasticMQ | 9324 | Message Queue |
| DynamoDB | 8000 | NoSQL Database |

---

## 🚀 Next Steps

Once deployed, you can:
1. Submit research queries through the API
2. Watch the agents process in parallel
3. Get synthesized results with confidence scores
4. Add more agents to expand capabilities

---

## 💡 Pro Tips

- Use `docker-compose logs -f` to watch real-time logs
- Check `http://localhost:3000/admin/queues` for queue monitoring
- API documentation auto-updates at `/api`
- All services auto-restart if they crash

---

## Need Help?

Run the diagnostic script:
```cmd
check-docker.bat
```

This will show you exactly what's working and what needs attention.