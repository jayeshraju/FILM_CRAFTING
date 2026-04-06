import dotenv from 'dotenv';

dotenv.config();

const mongoUri = process.env.MONGODB_URI ||
  'mongodb://localhost:27017/filmcraft';

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  mongoUri,
  jwtSecret: process.env.JWT_SECRET || 'your_jwt_secret_key_change_in_production',
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
  firebaseStorageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
  firebaseServiceAccount: process.env.FIREBASE_SERVICE_ACCOUNT || '',
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  corsOrigin: process.env.CORS_ORIGIN || process.env.FRONTEND_URL || 'http://localhost:5173',
  
  // Security Settings
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  enableHelmetCSP: process.env.ENABLE_HELMET_CSP === 'true',
  enableHelmetHSTS: process.env.ENABLE_HELMET_HSTS === 'true',
  
  // Monitoring & Logging
  logLevel: process.env.LOG_LEVEL || 'info',
  sentryDSN: process.env.SENTRY_DSN || '',
  
  // Database Backup
  backupEnabled: process.env.BACKUP_ENABLED === 'true',
  backupIntervalHours: parseInt(process.env.BACKUP_INTERVAL_HOURS || '24', 10),
  
  // API Key Management
  apiKeyRotationDays: parseInt(process.env.API_KEY_ROTATION_DAYS || '90', 10),
  
  // Determine if production
  isProduction: process.env.NODE_ENV === 'production',
  isStaging: process.env.NODE_ENV === 'staging',
  isDevelopment: process.env.NODE_ENV === 'development',
};

console.log(`[CONFIG] Environment: ${config.env}`);
console.log(`[CONFIG] MongoDB URI: ${mongoUri.replace(/:([^@]+)@/, ':***@')}`);
console.log(`[CONFIG] CORS Origin: ${config.corsOrigin}`);
console.log(`[CONFIG] Rate Limit: ${config.rateLimitMaxRequests} requests per ${config.rateLimitWindowMs / 60000} minutes`);

export default config;
