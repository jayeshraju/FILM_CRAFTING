import fs from 'fs';
import path from 'path';

const LOG_DIR = 'logs';

// Ensure logs directory exists
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

interface LogEntry {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  message: string;
  context?: string;
  error?: any;
  userId?: string;
  requestId?: string;
  metadata?: Record<string, any>;
}

class Logger {
  private logFile: string;
  private errorFile: string;
  private isDevelopment: boolean;

  constructor() {
    this.isDevelopment = process.env.NODE_ENV === 'development';
    const date = new Date().toISOString().split('T')[0];
    this.logFile = path.join(LOG_DIR, `app-${date}.log`);
    this.errorFile = path.join(LOG_DIR, `errors-${date}.log`);
  }

  private formatLogEntry(entry: LogEntry): string {
    return JSON.stringify({
      ...entry,
      error: entry.error ? {
        name: entry.error.name,
        message: entry.error.message,
        stack: this.isDevelopment ? entry.error.stack : undefined
      } : undefined
    });
  }

  private writeToFile(filepath: string, entry: LogEntry): void {
    try {
      const logEntry = this.formatLogEntry(entry);
      fs.appendFileSync(filepath, logEntry + '\n');
    } catch (err) {
      console.error('Failed to write to log file:', err);
    }
  }

  info(message: string, context?: string, metadata?: Record<string, any>): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'INFO',
      message,
      context,
      metadata
    };
    this.writeToFile(this.logFile, entry);
    if (this.isDevelopment) console.log(`[INFO] ${message}`, metadata || '');
  }

  warn(message: string, context?: string, metadata?: Record<string, any>): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'WARN',
      message,
      context,
      metadata
    };
    this.writeToFile(this.logFile, entry);
    if (this.isDevelopment) console.warn(`[WARN] ${message}`, metadata || '');
  }

  error(message: string, error?: any, context?: string, userId?: string): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'ERROR',
      message,
      error,
      context,
      userId
    };
    this.writeToFile(this.errorFile, entry);
    if (this.isDevelopment) {
      console.error(`[ERROR] ${message}`, error || '');
    }
  }

  debug(message: string, metadata?: Record<string, any>): void {
    if (!this.isDevelopment) return;
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'DEBUG',
      message,
      metadata
    };
    this.writeToFile(this.logFile, entry);
    console.debug(`[DEBUG] ${message}`, metadata || '');
  }

  // Log API request
  logRequest(method: string, path: string, status: number, duration: number, userId?: string): void {
    this.info(`${method} ${path} - ${status}`, 'API_REQUEST', {
      method,
      path,
      status,
      duration: `${duration}ms`,
      userId
    });
  }

  // Log authentication event
  logAuth(event: 'LOGIN' | 'LOGOUT' | 'REGISTER' | 'TOKEN_REFRESH', userId: string, metadata?: any): void {
    this.info(`Authentication: ${event}`, 'AUTH', {
      event,
      userId,
      ...metadata
    });
  }

  // Log database operations
  logDB(operation: 'CREATE' | 'READ' | 'UPDATE' | 'DELETE', collection: string, duration: number): void {
    this.info(`DB: ${operation}`, 'DATABASE', {
      operation,
      collection,
      duration: `${duration}ms`
    });
  }

  // Log critical errors
  logCritical(message: string, error: any, userId?: string): void {
    this.error(message, error, 'CRITICAL', userId);
    // In production, you might send this to an external service like Sentry
    console.error(`CRITICAL: ${message}`, error);
  }

  // Get logs summary
  getLogsSummary(): { totalErrors: number; totalRequests: number; lastError?: any } {
    try {
      const errorContent = fs.existsSync(this.errorFile)
        ? fs.readFileSync(this.errorFile, 'utf-8').split('\n').filter(l => l.trim())
        : [];
      const logContent = fs.existsSync(this.logFile)
        ? fs.readFileSync(this.logFile, 'utf-8').split('\n').filter(l => l.trim() && l.includes('API_REQUEST'))
        : [];

      return {
        totalErrors: errorContent.length,
        totalRequests: logContent.length,
        lastError: errorContent.length > 0 ? JSON.parse(errorContent[errorContent.length - 1]) : undefined
      };
    } catch (err) {
      return { totalErrors: 0, totalRequests: 0 };
    }
  }
}

export const logger = new Logger();
