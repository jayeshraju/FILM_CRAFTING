# Deployment Guide

## Prerequisites

- Node.js 18+ installed
- Docker and Docker Compose installed
- MongoDB 7.0+
- Firebase project created (for storage and auth)

## Local Development Setup

### 1. Clone and Install Dependencies

```bash
cd filmcraft
npm install
```

### 2. Setup Environment Variables

**Backend** (`.env`):
```bash
cp backend/.env.example backend/.env
# Edit backend/.env with your configuration
```

**Mobile** (`.env`):
```bash
cp mobile/.env.example mobile/.env
# Edit mobile/.env with your API URL
```

### 3. Start Database with Docker

```bash
docker-compose up -d
```

This will start:
- MongoDB on `localhost:27017`
- Mongo Express on `localhost:8081` (admin: admin/admin)

### 4. Run Backend

```bash
npm run dev:backend
```

Server will start on `http://localhost:5000`

### 5. Run Mobile App (Development)

```bash
npm run dev:mobile
```

This will start Expo server for iOS/Android development.

## Production Deployment

### Docker Deployment

```bash
# Build full stack
docker-compose -f docker-compose.yml build

# Run production stack
docker-compose up -d
```

### AWS Deployment

#### Backend (EC2/ECS)

1. Build Docker image:
```bash
docker build -t filmcraft-backend:latest ./backend
```

2. Push to ECR:
```bash
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin YOUR_AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com
docker tag filmcraft-backend:latest YOUR_AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/filmcraft-backend:latest
docker push YOUR_AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/filmcraft-backend:latest
```

3. Deploy using ECS/Fargate

#### Mobile App (Expo/Firebase)

1. Build APK/IPA:
```bash
# For Android
eas build --platform android

# For iOS
eas build --platform ios
```

2. Submit to stores:
```bash
eas submit
```

### Database (MongoDB Atlas)

1. Create MongoDB Atlas cluster
2. Update `MONGODB_URI` in backend `.env`:
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/filmcraft
```

### Storage (AWS S3 or Firebase Storage)

Configure in backend environment variables:
```
FIREBASE_STORAGE_BUCKET=your-bucket.appspot.com
```

## Scaling Strategy

### Horizontal Scaling

- Use load balancer (AWS ALB) for backend
- Database: MongoDB replica set
- File storage: S3 with CloudFront CDN

### Monitoring

- CloudWatch for logs and metrics
- NewRelic or Datadog for APM
- PagerDuty for alerts

### Performance Optimization

- Redis cache for sessions
- GraphQL optimization for mobile
- Image optimization on upload
- Lazy loading for feeds

## Security Checklist

- [ ] Change JWT_SECRET in production
- [ ] Enable HTTPS/SSL certificates
- [ ] Setup rate limiting
- [ ] Configure CORS properly
- [ ] Use environment variables for secrets
- [ ] Enable database authentication
- [ ] Setup backup strategy
- [ ] Enable API key rotation
- [ ] Implement request signing
- [ ] Setup DDoS protection

## Troubleshooting

### MongoDB Connection Issues
```bash
# Test connection
docker logs filmcraft_mongodb

# Reset MongoDB
docker-compose down -v
docker-compose up -d --force-recreate
```

### Backend Won't Start
```bash
# Check logs
docker logs filmcraft_backend

# Install dependencies
cd backend && npm install
```

### Mobile App Won't Connect
- Verify API URL in `.env`
- Check backend is running
- Ensure network connectivity
- Clear app cache
