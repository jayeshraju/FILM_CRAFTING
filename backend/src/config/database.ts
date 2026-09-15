import mongoose from 'mongoose';
import { config } from './index.js';

let isConnected = false;

export const connectDB = async (maxRetries = 5): Promise<void> => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await mongoose.connect(config.mongoUri, {
        connectTimeoutMS: 30000,
        socketTimeoutMS: 45000,
        serverSelectionTimeoutMS: 30000,
        bufferCommands: false,
        maxPoolSize: 10,
      });

      isConnected = true;
      console.log(`✓ MongoDB connected successfully (attempt ${attempt})`);

      mongoose.connection.on('error', (err) => {
        console.error('✗ MongoDB connection error:', err);
        isConnected = false;
      });
      mongoose.connection.on('disconnected', () => {
        console.error('✗ MongoDB disconnected');
        isConnected = false;
      });
      mongoose.connection.on('reconnected', () => {
        console.log('✓ MongoDB reconnected');
        isConnected = true;
      });
      return;
    } catch (error: any) {
      console.warn(`⚠ MongoDB connection attempt ${attempt}/${maxRetries} failed:`, error.message);
      if (attempt === maxRetries) {
        console.error('✗ All MongoDB connection attempts failed.');
        console.error('→ Go to https://cloud.mongodb.com → Network Access → Add IP Address → Allow from Anywhere (0.0.0.0/0)');
        throw new Error(`MongoDB connection failed: ${error.message}`);
      }
      // Exponential backoff: 2s, 4s, 8s...
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
    }
  }
};

export const connectDBBackground = (maxRetries = 10): void => {
  const attempt = async () => {
    for (let i = 1; i <= maxRetries; i++) {
      try {
        await mongoose.connect(config.mongoUri, {
          connectTimeoutMS: 30000,
          socketTimeoutMS: 60000,
          serverSelectionTimeoutMS: 30000,
          bufferCommands: false,
          maxPoolSize: 10,
        });
        isConnected = true;
        console.log(`✓ MongoDB connected (background, attempt ${i})`);
        
        // Initialize GridFS after successful connection
        const { initializeGridFS } = await import('../utils/gridfs');
        initializeGridFS();
        console.log('✓ GridFS initialized');
        
        mongoose.connection.on('error', () => { isConnected = false; });
        mongoose.connection.on('disconnected', () => { isConnected = false; });
        mongoose.connection.on('reconnected', () => { isConnected = true; });
        return;
      } catch (err: any) {
        console.warn(`⚠ MongoDB background attempt ${i}/${maxRetries}:`, err.message);
        if (i < maxRetries) {
          await new Promise(r => setTimeout(r, Math.min(5000 * i, 30000)));
        }
      }
    }
    console.error('✗ Could not connect to MongoDB. Check Atlas Network Access IP whitelist.');
  };
  attempt();
};

export const getIsConnected = () => isConnected;

export const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    console.log('✓ MongoDB disconnected');
  } catch (error) {
    console.error('✗ MongoDB disconnection failed:', error);
    process.exit(1);
  }
};
