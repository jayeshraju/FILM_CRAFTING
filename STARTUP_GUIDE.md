# FilmCraft - Complete Setup & Running Guide

## ✅ Installation Complete!

All dependencies have been successfully installed for:
- ✓ Backend (Express + Node.js)
- ✓ Mobile (React Native + Expo)
- ✓ Root workspace

## 🚀 Quick Start

### Step 1: Start MongoDB with Docker

```bash
# Make sure Docker is installed
docker --version

# Start MongoDB
docker-compose up -d
```

This will start:
- **MongoDB** on `localhost:27017`
- **Mongo Express** on `http://localhost:8081` (Admin UI)

### Step 2: Start the Backend Server

**In Terminal 1:**
```bash
npm run dev:backend
```

Expected output:
```
✓ MongoDB connected successfully
✓ Server running on port 5000
✓ Environment: development
```

The server will be available at: `http://localhost:5000`

### Step 3: Start the Mobile App (in another terminal)

**In Terminal 2:**
```bash
npm run dev:mobile
```

This will launch Expo and show you a QR code. Scan it with the Expo Go app on your phone.

## 📋 Available Commands

### Development
```bash
# Start both backend and mobile
npm run dev

# Start only backend
npm run dev:backend

# Start only mobile
npm run dev:mobile
```

### Building
```bash
# Build all
npm run build

# Build backend only
npm run build --workspace=backend

# Build mobile only
npm run build --workspace=mobile
```

### Testing
```bash
npm test
```

## 🗄️ Database

### Access MongoDB Admin UI
- **URL**: `http://localhost:8081`
- **Username**: admin
- **Password**: admin

### MongoDB Connection String
```
mongodb://admin:password123@localhost:27017/filmcraft?authSource=admin
```

## 🔌 API Endpoints

### Base URL
```
http://localhost:5000/api
```

### Available Endpoints

#### Authentication
- `POST /auth/register` - Create new account
- `POST /auth/login` - Login
- `GET /auth/me` - Get current user

#### Posts
- `POST /posts` - Create post
- `GET /posts/feed` - Get feed
- `POST /posts/:id/like` - Like post
- `POST /posts/:id/comments` - Add comment

#### Users
- `GET /users/search` - Search users
- `POST /users/:id/follow` - Follow user
- `GET /users/recommendations` - Get recommendations

#### Projects
- `POST /projects` - Create project
- `GET /projects` - Get user projects
- `POST /projects/:id/team` - Invite team member

#### Chat
- `GET /chats/list` - Get user chats
- `POST /chats/:id/messages` - Send message

#### Notifications
- `GET /notifications` - Get notifications
- `POST /notifications/:id/read` - Mark as read

## 🔍 Testing the API

### Using cURL
```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "filmmaker@example.com",
    "password": "testpass123",
    "firstName": "John",
    "lastName": "Doe",
    "roles": ["director"]
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "filmmaker@example.com",
    "password": "testpass123"
  }'
```

### Using Postman
Import the API endpoints and test them with Postman collection.

## 📱 Mobile App Features

The mobile app includes:
- User authentication (register/login)
- Role-based onboarding
- Social feed
- User profiles and portfolio
- Search and discovery
- Project management
- Real-time chat
- Notifications

## 🛠️ Troubleshooting

### MongoDB Connection Failed
```bash
# Check if containers are running
docker ps

# Restart MongoDB
docker-compose restart mongodb

# View logs
docker logs filmcraft_mongodb
```

### Backend won't start
```bash
# Kill process on port 5000
# On Windows:
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Try different port
PORT=5001 npm run dev:backend
```

### Mobile app can't connect to backend
- Ensure backend is running on `localhost:5000`
- Check if firewall allows connections
- On Android emulator, use `10.0.2.2:5000` instead of `localhost:5000`
- Clear app data and restart

## 📚 Additional Resources

- [API Documentation](../docs/API.md)
- [Database Schema](../docs/SCHEMA.md)
- [Deployment Guide](../docs/DEPLOYMENT.md)
- [Architecture & Requirements](../docs/REQUIREMENTS.md)

## 🎬 Next Steps

1. **Explore the codebase**
   - Backend: `backend/src/`
   - Mobile: `mobile/src/`

2. **Test the API**
   - Register a test account
   - Create a post
   - Follow other users

3. **Customize**
   - Update the theme colors
   - Modify profile fields
   - Add new features

4. **Deploy**
   - See [Deployment Guide](../docs/DEPLOYMENT.md) for production setup

## ✨ Key Features

- [x] User authentication with JWT
- [x] Role-based profiles
- [x] Social feed system
- [x] Project management
- [x] Real-time chat via Socket.IO
- [x] Notifications system
- [x] Search and discovery
- [x] Portfolio management
- [x] Team collaboration

## 🔒 Security Notes

- Change `JWT_SECRET` in production (`backend/.env`)
- Use environment variables for sensitive data
- Enable HTTPS in production
- Implement rate limiting
- Validate all user inputs

## 📝 Project Structure

```
filmcraft/
├── backend/              # Express API server
│   ├── src/
│   │   ├── models/       # MongoDB schemas
│   │   ├── controllers/  # Request handlers
│   │   ├── services/     # Business logic
│   │   ├── routes/       # API routes
│   │   └── middleware/   # Auth, error handling
│   ├── package.json
│   └── .env
├── mobile/              # React Native app
│   ├── src/
│   │   ├── screens/      # App screens
│   │   ├── components/   # Reusable components
│   │   ├── services/     # API calls
│   │   ├── store/        # Redux state
│   │   └── navigation/   # Navigation setup
│   ├── App.tsx
│   └── package.json
├── docs/                # Documentation
└── docker-compose.yml   # Docker setup
```

---

**Happy Building! 🎬🚀**

For issues or questions, refer to the docs or join our community.
