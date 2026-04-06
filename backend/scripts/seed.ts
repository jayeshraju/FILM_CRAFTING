#!/usr/bin/env node

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../src/config/database.js';
import { User } from '../src/models/User.js';

const PASSWORD
