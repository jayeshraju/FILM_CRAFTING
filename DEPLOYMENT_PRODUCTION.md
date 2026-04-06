# FilmCraft Production Deployment Guide

## Overview
Complete step-by-step guide to deploy FilmCraft to production using industry best practices.

## Pre-Deployment Checklist

### Phase 1: Preparation (Before Deployment)

- [ ] All tests passing
- [ ] Security audit completed (see SECURITY.md)
- [ ] Secrets generated and stored
- [ ] Database backed up
- [ ] Load testing completed
- [ ] Disaster recovery plan documented
- [ ] Monitoring configured
- [ ] Team communication plan established

### Phase 2: Pre-Production (Staging Environment)

#### 2.1: Deploy to Staging
```bash
# 1. Create staging branch
git checkout -b staging
git push origin staging

# 2. Build staging Docker images
docker build -t filmcraft-backend:staging ./backend
docker build -t filmcraft-web:staging ./web

# 3. Deploy to staging infrastructure
./_scripts/deploy-staging.sh

# 4. Run smoke tests
npm run test:e2e -- --environment=staging

# 5. Performance testing
npm run test:load -- --environment=staging
```

#### 2.2: Staging Validation
- [ ] API endpoints responding
- [ ] Database connections working
- [ ] Frontend loading correctly
- [ ] Real-time features (Socket.IO) working
- [ ] File uploads functional
- [ ] Authentication complete flow
- [ ] Rate limiting working
- [ ] CORS configured correctly
- [ ] Security headers present

### Phase 3: Production Deployment

#### 3.1: Infrastructure Setup (First Time Only)

**AWS Example with ECS/Fargate:**

```bash
# 1. Create ECR repositories
aws ecr create-repository --repository-name filmcraft-backend
aws ecr create-repository --repository-name filmcraft-web

# 2. Push images to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin YOUR_AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com

docker tag filmcraft-backend:latest YOUR_AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/filmcraft-backend:latest
docker push YOUR_AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/filmcraft-backend:latest

docker tag filmcraft-web:latest YOUR_AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/filmcraft-web:latest
docker push YOUR_AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/filmcraft-web:latest

# 3. Create RDS for MongoDB Atlas
# Use MongoDB Atlas console at https://cloud.mongodb.com

# 4. Configure AWS Secrets Manager
aws secretsmanager create-secret --name filmcraft/prod --secret-string '{
  "JWT_SECRET": "your-secret-here",
  "DATABASE_PASSWORD": "your-password-here",
  "DATABASE_USER": "filmcraft_prod"
}'

# 5. Create ECS cluster
aws ecs create-cluster --cluster-name filmcraft-prod

# 6. Create ALB (Application Load Balancer)
# Use AWS Console or Terraform

# 7. Create CloudFront distribution for static assets
# Use AWS Console
```

#### 3.2: Environment Configuration

**Production .env for backend:**
```bash
# Copy from .env.production and update with real values
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://filmcraft_prod:${DB_PASSWORD}@cluster.mongodb.net/filmcraft
JWT_SECRET=${JWT_SECRET}
FRONTEND_URL=https://filmcraft.com
CORS_ORIGIN=https://filmcraft.com,https://www.filmcraft.com
FIREBASE_PROJECT_ID=filmcraft-production
FIREBASE_STORAGE_BUCKET=filmcraft-production.appspot.com
SENTRY_DSN=${SENTRY_DSN}
LOG_LEVEL=info
RATE_LIMIT_MAX_REQUESTS=100
RATE_LIMIT_WINDOW_MS=900000
BACKUP_ENABLED=true
BACKUP_INTERVAL_HOURS=24
```

#### 3.3: Database Migration

```bash
# 1. Create database backup
mongodump --uri "mongodb://localhost:27017/filmcraft" --archive=backup-$(date +%s).archive

# 2. Create indexes
npm run db:create-indexes

# 3. Migrate data (if applicable)
npm run db:migrate

# 4. Verify migration
npm run db:validate
```

#### 3.4: Deploy Backend

```bash
# 1. Build production Docker image
docker build --target=production -t filmcraft-backend:v1.0.0 ./backend

# 2. Push to registry
docker push YOUR_REGISTRY/filmcraft-backend:v1.0.0

# 3. Deploy to ECS/Kubernetes
# Option A: ECS Task Definition
aws ecs register-task-definition --cli-input-json file://task-definition.json
aws ecs update-service --cluster filmcraft-prod --service filmcraft-backend --force-new-deployment

# Option B: Kubernetes
kubectl apply -f k8s/backend-deployment.yaml

# 4. Verify deployment
curl https://api.filmcraft.com/health
```

#### 3.5: Deploy Frontend

```bash
# 1. Build production bundle
npm run build --workspace=web

# 2. Upload to S3
aws s3 sync dist s3://filmcraft-web-prod --delete --cache-control "public, max-age=86400"

# 3. Invalidate CloudFront
aws cloudfront create-invalidation --distribution-id E1234567890ABC --paths "/*"

# 4. Verify deployment
curl https://filmcraft.com
```

#### 3.6: Database & Storage Setup

**MongoDB Atlas Configuration:**
```
1. Create production cluster
2. Set network access to production server IPs
3. Enable backup: Daily snapshots, 30-day retention
4. Create backup user with read-only access
5. Enable audit logging
6. Monitor CPU, memory, disk usage
```

**S3 for File Storage:**
```bash
# Create bucket
aws s3 mb s3://filmcraft-production-uploads --region us-east-1

# Set versioning
aws s3api put-bucket-versioning --bucket filmcraft-production-uploads --versioning-configuration Status=Enabled

# Set lifecycle policy
aws s3api put-bucket-lifecycle-configuration --bucket filmcraft-production-uploads --lifecycle-configuration file://lifecycle.json

# Enable encryption
aws s3api put-bucket-encryption --bucket filmcraft-production-uploads --server-side-encryption-configuration file://encryption.json

# Block public access
aws s3api put-public-access-block --bucket filmcraft-production-uploads --public-access-block-configuration "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"
```

### Phase 4: Post-Deployment Validation

#### 4.1: Health Checks
```bash
# Backend health
curl https://api.filmcraft.com/health
# Response: { "status": "ok", "database": "connected" }

# Frontend accessibility
curl https://filmcraft.com
```

#### 4.2: Smoke Tests
```bash
# Run production smoke tests
npm run test:smoke -- --environment=production

# Tests should include:
# - User registration
# - User login
# - Create post
# - Upload media
# - Send message
# - Follow user
```

#### 4.3: Performance Baseline
```bash
# Measure API response times
ab -n 1000 -c 10 https://api.filmcraft.com/health

# Monitor database performance
mongostat --uri "mongodb+srv://..." --interval 5

# Check frontend load time
lighthouse https://filmcraft.com --output json
```

### Phase 5: Monitoring & Maintenance

#### 5.1: Set Up Monitoring

**CloudWatch Dashboards:**
- [ ] CPU usage
- [ ] Memory usage
- [ ] Disk I/O
- [ ] Network throughput
- [ ] API response times
- [ ] Error rates
- [ ] Request count

**Alerts Configuration:**
- [ ] CPU > 80%
- [ ] Memory > 85%
- [ ] Error rate > 1%
- [ ] API latency > 1s
- [ ] Database connection failures
- [ ] Disk space < 10%

#### 5.2: Error Tracking with Sentry
```bash
npm install --save @sentry/node

# In server.ts
Sentry.init({
  dsn: config.sentryDSN,
  environment: 'production',
  tracesSampleRate: 0.1,
  integrations: [
    new Sentry.Integrations.Http({ request: true }),
    new Sentry.Integrations.Postgres(),
  ],
});
```

#### 5.3: Log Aggregation
Option 1: AWS CloudWatch Logs
```javascript
const winston = require('winston');
const WinstonCloudWatch = require('winston-cloudwatch');

winston.add(new WinstonCloudWatch({
  logGroupName: '/aws/ecs/filmcraft-backend',
  logStreamName: `${new Date().toISOString()}`,
  awsRegion: 'us-east-1',
  messageFormatter: ({ level, message, meta }) => `[${level}] ${message} ${JSON.stringify(meta)}`
}));
```

Option 2: ELK Stack (Self-hosted)
```javascript
const winston = require('winston');
elasticsearch = require('winston-elasticsearch');

winston.add(new elasticsearch({
  clientOpts: { node: 'http://elasticsearch:9200' },
  index: 'filmcraft-logs'
}));
```

### Phase 6: Rollback Procedure

If critical issues occur after deployment:

```bash
# 1. Identify the issue
# Check logs, error tracking, metrics

# 2. Prepare rollback
git checkout v1.0.0  # Previous stable version
npm run build

# 3. Rollback backend
aws ecs update-service --cluster filmcraft-prod --service filmcraft-backend \
  --force-new-deployment --task-definition filmcraft-backend:5

# 4. Rollback frontend
aws cloudfront create-invalidation --distribution-id E1234567890ABC --paths "/*"
aws s3 sync s3://filmcraft-web-rollback dist --region us-east-1

# 5. Monitor recovery
# Watch error rates, API response times, database load

# 6. Post-mortem
# Document what went wrong and why

# 7. Redeploy with fixes
# Only after root cause is identified and fixed
```

## Scheduled Maintenance

### Daily Tasks
- [ ] Monitor error tracking
- [ ] Check database performance
- [ ] Review access logs for anomalies

### Weekly Tasks
- [ ] Check dependency updates
- [ ] Review security logs
- [ ] Test backup restoration
- [ ] Performance review

### Monthly Tasks
- [ ] Security audit
- [ ] npm audit
- [ ] Database optimization (ANALYZE, VACUUM)
- [ ] SSL certificate check (until 30 days before expiry)

### Quarterly Tasks
- [ ] Full security penetration test
- [ ] Load testing
- [ ] Disaster recovery drill
- [ ] Capacity planning

## Incident Response

### Critical Issue (P0)
- Response time: 15 minutes
- Action: Rollback or fix immediately
- Communication: Notify team and status page

### High Priority (P1)
- Response time: 1 hour
- Action: Deploy hotfix or workaround
- Communication: Update status page

### Medium Priority (P2)
- Response time: 4 hours
- Action: Schedule fix in next deployment
- Communication: Document in issue tracker

### Low Priority (P3)
- Response time: Next business day
- Action: Include in planned release
- Communication: Document for roadmap

## Deployment Automation

### GitHub Actions Workflow

```yaml
name: Production Deployment

on:
  push:
    tags:
      - 'v*'

env:
  AWS_REGION: us-east-1
  ECR_REGISTRY: ${{ secrets.AWS_ACCOUNT_ID }}.dkr.ecr.${{ env.AWS_REGION }}.amazonaws.com

jobs:
  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Run npm audit
        run: npm audit --audit-level=moderate
      - name: SAST with ESLint
        run: npm run lint

  build:
    needs: security
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Build backend
        run: docker build -t ${{ env.ECR_REGISTRY }}/filmcraft-backend:${{ github.ref_name }} ./backend
      - name: Build frontend
        run: docker build -t ${{ env.ECR_REGISTRY }}/filmcraft-web:${{ github.ref_name }} ./web

  test:
    needs: build
    runs-on: ubuntu-latest
    services:
      mongodb:
        image: mongo:latest
        options: --health-cmd="mongo --eval 'db.adminCommand(\"ping\")'" --health-interval=10s --health-timeout=5s --health-retries=5
    steps:
      - uses: actions/checkout@v2
      - name: Run tests
        run: npm test

  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - name: Push to ECR
        run: |
          aws ecr get-login-password --region ${{ env.AWS_REGION }} | docker login --username AWS --password-stdin ${{ env.ECR_REGISTRY }}
          docker push ${{ env.ECR_REGISTRY }}/filmcraft-backend:${{ github.ref_name }}
          docker push ${{ env.ECR_REGISTRY }}/filmcraft-web:${{ github.ref_name }}

      - name: Deploy to ECS
        run: |
          aws ecs update-service --cluster filmcraft-prod --service filmcraft-backend --force-new-deployment

      - name: Verify deployment
        run: |
          bash ./deploy-verify.sh
          
  notify:
    if: always()
    needs: [security, build, test, deploy]
    runs-on: ubuntu-latest
    steps:
      - name: Notify Slack
        uses: slackapi/slack-github-action@v1
        with:
          webhook-url: ${{ secrets.SLACK_WEBHOOK }}
          payload: |
            {
              "text": "Production Deployment ${{ job.status }}",
              "blocks": [
                {
                  "type": "section",
                  "text": {
                    "type": "mrkdwn",
                    "text": "Version: ${{ github.ref_name }}\nStatus: ${{ job.status }}"
                  }
                }
              ]
            }
```

## Troubleshooting

### Backend won't start
```bash
# Check logs
kubectl logs -l app=filmcraft-backend -f

# Check environment variables
kubectl describe pod <pod-name>

# Check resource limits
kubectl top pod

# Restart pods
kubectl rollout restart deployment/filmcraft-backend
```

### Database connection issues
```bash
# Verify connection string
echo $MONGODB_URI

# Test connection
mongosh "$MONGODB_URI"

# Check network access
aws ec2 describe-security-groups --group-ids sg-xxxxx
```

### High latency
```bash
# Check database metrics
mongosh --eval "db.serverStatus()"

# Check node process memory
ps aux | grep node

# Check disk I/O
iostat -xz 1

# Horizontal scale if needed
kubectl scale deployment filmcraft-backend --replicas=3
```

## Success Criteria

Deployment is successful when:
- ✅ All health checks passing
- ✅ API responding within SLA (<1s)
- ✅ Error rate < 0.1%
- ✅ Database replicating correctly
- ✅ Backups running successfully
- ✅ Monitoring alerts configured
- ✅ Team trained on new systems

---

**Version**: 1.0.0
**Last Updated**: April 6, 2026
**Maintainer**: DevOps Team
