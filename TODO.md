# MongoDB Timeout Fix - Login/Signup Error

Status: In Progress

## Steps (Approved Plan)

### 1. Backend Database Connection Improvements
- [x] Edit `backend/src/config/database.ts`: Add retry logic (5 attempts, exponential backoff), increase timeouts (connectTimeoutMS: 30000, socketTimeoutMS: 45000), strict connection check - fail server start if DB not ready.
- [x] Edit `backend/src/models/User.ts`: Add explicit `userSchema.index({ email: 1 })`.

### 2. Auth Service Error Handling
- [x] Edit `backend/src/services/AuthService.ts`: Wrap DB operations in try-catch for timeout/disconnect errors → throw 'Database service unavailable - please restart with docker compose up -d'.

### 3. Configuration Detection
- [x] Edit `backend/src/config/index.ts`: Auto-detect if running in Docker → use service URI `mongodb://admin:password123@mongodb:27017/...`, else localhost.

### 4. Docker Compose Reliability
- [x] Edit `docker-compose.yml`: Add `restart: unless-stopped` to mongodb/backend services.

### 5. Documentation
- [x] Edit `README.md`: Add clear startup section with `docker compose up -d`, verify MongoDB connection.

### 6. Deployment & Testing
- [ ] Run `docker compose up -d`
- [ ] Backend: `cd backend && npm run dev` (or docker backend)
- [ ] Test: Login/Signup in mobile app, check backend logs for '✓ MongoDB connected'
- [ ] Verify: `docker compose logs mongodb`, `curl http://localhost:5000/api/auth/health` (add health if needed)
- [ ] [ ] Frontend: Improve error messages on API failure

## Commands to Run After Edits
```
docker compose up -d mongodb
# Wait 30s for Mongo ready
docker compose up -d backend
cd ../mobile
npx expo start
```

**Next Step:** User model indexes & AuthService error handling (completed)
