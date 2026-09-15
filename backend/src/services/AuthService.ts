import { User } from '../models/User.js';
import { generateToken } from '../utils/jwt.js';
import bcryptjs from 'bcryptjs';

export class AuthService {
  static async register(email: string, password: string, firstName: string, lastName: string, roles?: string[]) {
    try {
      // Check if user exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        throw new Error('User already exists');
      }

      // Create new user
      const user = new User({
        email,
        password,
        firstName,
        lastName,
        ...(roles && roles.length > 0 ? { roles } : {}),
      });

      await user.save();

      // Generate token
      const token = generateToken(user._id.toString(), user.email);

      return {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          roles: user.roles,
        },
        token,
      };
    } catch (error: any) {
      if (error.message.includes('Mongo') || error.message.includes('timeout') || error.name === 'MongoTimeoutError') {
        throw new Error('Database service unavailable. Please run `docker compose up -d mongodb` and try again.');
      }
      throw error;
    }
  }

  static async login(email: string, password: string) {
    try {
      const user = await User.findOne({ email }).select('+password');
      if (!user) {
        throw new Error('Invalid credentials');
      }

      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        throw new Error('Invalid credentials');
      }

      const token = generateToken(user._id.toString(), user.email);

      return {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          roles: user.roles,
          avatar: user.avatar,
        },
        token,
      };
    } catch (error: any) {
      if (error.message.includes('Mongo') || error.message.includes('timeout') || error.name === 'MongoTimeoutError') {
        throw new Error('Database service unavailable. Please run `docker compose up -d mongodb` and try again.');
      }
      throw error;
    }
  }

  static async getUserById(userId: string) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }
      return user;
    } catch (error: any) {
      if (error.message.includes('Mongo') || error.message.includes('timeout')) {
        throw new Error('Database service unavailable');
      }
      throw error;
    }
  }

  static async updateProfile(userId: string, updates: Record<string, any>) {
    try {
      const user = await User.findByIdAndUpdate(userId, updates, { new: true });
      if (!user) {
        throw new Error('User not found');
      }
      return user;
    } catch (error: any) {
      if (error.message.includes('Mongo') || error.message.includes('timeout')) {
        throw new Error('Database service unavailable');
      }
      throw error;
    }
  }
}

