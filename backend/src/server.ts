import express from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { connectDBBackground, getIsConnected } from './config/database.js';
import { config } from './config/index.js';
import { errorHandler } from './middleware/error.js';
import { monitoringMiddleware } from './middleware/monitoring.js';
// GridFS initialized in database config

// Import routes
import authRoutes from './routes/auth.js';
import userRoutes from './routes/user.js';
import postsRoutes from './routes/posts.js';
import mediaRoutes from './routes/media.js';
import projectRoutes from './routes/project.js';
import chatRoutes from './routes/chat.js';
import notificationRoutes from './routes/notification.js';
import monitoringRoutes from './routes/monitoring.js';
import taskRoutes from './routes/task.js';

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: config.frontendUrl,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
});

// Middleware
app.use(helmet({
  contentSecurityPolicy: config.enableHelmetCSP ? {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", config.frontendUrl],
    },
  } : false,
  hsts: config.enableHelmetHSTS ? {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  } : false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  noSniff: true,
  xssFilter: true,
  frameguard: { action: 'deny' },
}));
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(compression());
app.use(morgan('dev'));
app.use(monitoringMiddleware); // Track all requests for monitoring
// JSON body limit — media uploads use FormData (multer), not JSON base64
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ limit: '2mb', extended: true }));

// Rate limiting — use config values
const generalLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  message: 'Too many requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => config.isDevelopment, // Skip rate limiting in development
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per 15 minutes on auth routes
  message: 'Too many login attempts, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => config.isDevelopment, // Skip rate limiting in development
});

// Apply general rate limiter to all /api requests
app.use('/api/', generalLimiter);
// Apply stricter rate limiter to auth routes
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/login', authLimiter);

// Health check (always available, no auth)
app.get('/health', async (req, res) => {
  try {
    const connected = getIsConnected();
    let dbName: string | undefined;
    let collections: string[] = [];

    if (connected) {
      // Use the mongoose module already imported at top of file
      const mongooseModule = await import('mongoose');
      const conn = mongooseModule.default.connection;
      dbName = conn.db?.databaseName;
      try {
        const cols = await conn.db?.listCollections().toArray();
        collections = (cols ?? []).map((c: any) => c.name).sort();
      } catch { /* non-fatal */ }
    }

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      db: connected ? 'connected' : 'connecting',
      dbName,
      collections,
    });
  } catch (err: any) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

// Database status middleware — gives a friendly error if MongoDB not yet connected
app.use('/api', (req, res, next) => {
  if (!getIsConnected()) {
    return res.status(503).json({
      success: false,
      error: 'Database is still connecting. Please wait a moment and try again. ' +
        'If this persists, ensure your IP is whitelisted in MongoDB Atlas → Network Access.',
    });
  }
  next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/monitoring', monitoringRoutes); // Monitoring endpoints
app.use('/api/tasks', taskRoutes);

// Socket.IO - Real-time features
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on('join_chat', (chatId: string) => {
    socket.join(`chat_${chatId}`);
  });

  socket.on('send_message', (data: { chatId: string; message: any }) => {
    io.to(`chat_${data.chatId}`).emit('receive_message', data.message);
  });

  socket.on('join_user', (userId: string) => {
    socket.join(`user_${userId}`);
  });

  socket.on('notify', (data: { userId: string; notification: any }) => {
    io.to(`user_${data.userId}`).emit('notification', data.notification);
  });

  socket.on('join_project', (projectId: string) => {
    socket.join(`project_${projectId}`);
  });

  socket.on('project_update', (data: { projectId: string; update: any }) => {
    io.to(`project_${data.projectId}`).emit('project_update', data.update);
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
  });
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server immediately, connect DB in background
server.listen(config.port, () => {
  console.log(`✓ Server running on port ${config.port}`);
  console.log(`✓ Environment: ${config.env}`);
  console.log(`⏳ Connecting to MongoDB Atlas in background...`);
});

// Connect to MongoDB in background (non-blocking)
connectDBBackground();

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n✓ Server shutting down...');
  server.close(() => {
    process.exit(0);
  });
});
