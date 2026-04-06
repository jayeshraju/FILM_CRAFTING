# Quick Start Guide

## For Developers

### First Time Setup

1. **Clone the repo** (if applicable)
```bash
git clone <repository>
cd filmcraft
```

2. **Install root dependencies**
```bash
npm install
```

3. **Setup environment files**
```bash
# Backend
cp backend/.env.example backend/.env

# Mobile
cp mobile/.env.example mobile/.env
```

4. **Start MongoDB with Docker**
```bash
docker-compose up -d
```

5. **Install backend dependencies**
```bash
cd backend
npm install
cd ..
```

6. **Install mobile dependencies**
```bash
cd mobile
npm install
cd ..
```

### Running Development Environment

**Option 1: Run Both Backend and Mobile**
```bash
npm run dev
```

**Option 2: Run Individually**
```bash
# Terminal 1 - Backend
npm run dev:backend

# Terminal 2 - Mobile
npm run dev:mobile
```

### Testing

```bash
# Run all tests
npm test

# Backend tests only
npm test --workspace=backend

# Mobile tests only
npm test --workspace=mobile
```

### Building for Production

```bash
# Build all
npm run build

# Backend only
npm run build --workspace=backend

# Mobile only (Expo)
npm run build --workspace=mobile
```

## For Filmmakers (Using the App)

### Download & Install

1. **iOS App Store** (coming soon)
2. **Google Play Store** (coming soon)
3. **Web Browser**: Visit `https://filmcraft.app`

### First Time

1. Download and open FilmCraft
2. Sign up with email or Google account
3. Select your roles (director, producer, cinematographer, etc.)
4. Complete your profile with avatar and bio
5. Start connecting with other filmmakers!

### Main Features

- **Feed**: See what filmmakers you follow are up to
- **Search**: Find and connect with other professionals
- **Projects**: Create, manage, and collaborate on films
- **Messages**: Chat directly with collaborators
- **Notifications**: Stay updated on likes, comments, and invitations

## Troubleshooting

### Backend won't start
```bash
# Check if port 5000 is available
lsof -i :5000  # On macOS/Linux
netstat -ano | findstr :5000  # On Windows

# Try a different port
PORT=5001 npm run dev:backend
```

### MongoDB connection fails
```bash
# Check if Docker is running
docker ps

# Restart MongoDB
docker-compose restart mongodb

# Check logs
docker logs filmcraft_mongodb
```

### Mobile app can't connect to backend
- Ensure backend is running on `localhost:5000`
- Check `REACT_APP_API_URL` in mobile `.env`
- On Android emulator, use `10.0.2.2:5000` instead of `localhost:5000`
- On iOS simulator, use `localhost:5000`

### Port already in use
```bash
# Kill process on specific port
# macOS/Linux:
kill -9 $(lsof -t -i:5000)

# Windows:
taskkill /PID <PID> /F
```

## Getting Help

- Check `docs/` folder for detailed documentation
- Review API docs in `docs/API.md`
- Check GitHub issues
- Join our community Discord

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request
