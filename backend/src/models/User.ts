import mongoose from 'mongoose';
import bcryptjs from 'bcryptjs';

export enum UserRole {
  DIRECTOR = 'director',
  PRODUCER = 'producer',
  CINEMATOGRAPHER = 'cinematographer',
  EDITOR = 'editor',
  SCREENWRITER = 'screenwriter',
  ACTOR = 'actor',
  SOUND_DESIGNER = 'sound_designer',
  COLORIST = 'colorist',
  VFX_ARTIST = 'vfx_artist',
}

interface IUser extends mongoose.Document {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  roles: UserRole[];
  bio: string;
  avatar: string;
  location: string;
  website: string;
  phone: string;
  followers: mongoose.Types.ObjectId[];
  following: mongoose.Types.ObjectId[];
  followersCount: number;
  followingCount: number;
  skills: string[];
  portfolio: {
    title: string;
    description: string;
    mediaUrl: string;
    type: 'image';
  }[];
  firebaseUID?: string;
  isVerified: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(password: string): Promise<boolean>;
}

const userSchema = new mongoose.Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    password: { type: String, required: true, select: false },
    roles: [{ type: String, enum: Object.values(UserRole), default: UserRole.DIRECTOR }],
    bio: { type: String, default: '' },
    avatar: { type: String, default: '' },
    location: { type: String, default: '' },
    website: { type: String, default: '' },
    phone: { type: String, default: '' },
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    followersCount: { type: Number, default: 0 },
    followingCount: { type: Number, default: 0 },
    skills: [String],
    portfolio: [
      {
        title: String,
        description: String,
        mediaUrl: String,
        type: { type: String, enum: ['image'] },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    firebaseUID: String,
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Explicit indexes for performance
// Note: email has unique: true, so no need for explicit index
userSchema.index({ email: 1, isActive: 1 });
userSchema.index({ firebaseUID: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ roles: 1 });
// Follow graph traversal & Discover page
userSchema.index({ following: 1 });
userSchema.index({ followers: 1 });
// Text search for Discover search bar
userSchema.index({ firstName: 'text', lastName: 'text', bio: 'text' });

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcryptjs.genSalt(10);
  (this as any).password = await bcryptjs.hash((this as any).password, salt);
});

// Compare password method
userSchema.methods.comparePassword = async function (password: string): Promise<boolean> {
  return await bcryptjs.compare(password, (this as any).password);
};

export const User = mongoose.model<IUser>('User', userSchema);

