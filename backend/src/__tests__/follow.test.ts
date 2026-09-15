/**
 * Follow/Unfollow Integration Tests
 *
 * Tests the PATCH /api/users/:userId/follow endpoint end-to-end,
 * verifying MongoDB documents are updated atomically and correctly.
 *
 * Prerequisites:
 *   - Local MongoDB running at mongodb://localhost:27017/filmcraft_test
 *   - npm install --save-dev jest @types/jest supertest @types/supertest
 *
 * Run: npm run test -- --testPathPattern=follow --verbose
 */

import request from 'supertest';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';

// ── Minimal inline app for tests (avoids starting the real server) ────────
import express from 'express';
import userRoutes from '../routes/user.js';
import { authenticate } from '../middleware/auth.js';
import { generateToken } from '../utils/jwt.js';

const testApp = express();
testApp.use(express.json());
testApp.use('/api/users', userRoutes);

// ── Test data ──────────────────────────────────────────────────────────────
let userA: any;   // follower
let userB: any;   // target 1
let userC: any;   // target 2
let tokenA: string;

const TEST_DB = process.env.MONGODB_URI_TEST || 'mongodb://localhost:27017/filmcraft_test';

beforeAll(async () => {
    await mongoose.connect(TEST_DB);
    // Clean slate
    await User.deleteMany({});
    await Notification.deleteMany({});

    // Create 3 test users
    userA = await User.create({
        email: 'usera@test.com',
        password: 'password123',
        firstName: 'Alice',
        lastName: 'Director',
        roles: ['director'],
    });
    userB = await User.create({
        email: 'userb@test.com',
        password: 'password123',
        firstName: 'Bob',
        lastName: 'Producer',
        roles: ['producer'],
    });
    userC = await User.create({
        email: 'userc@test.com',
        password: 'password123',
        firstName: 'Carol',
        lastName: 'Editor',
        roles: ['editor'],
    });

    // JWT for userA — matches the format used in authenticate middleware
    tokenA = generateToken(userA._id.toString(), userA.email);
});

afterAll(async () => {
    await User.deleteMany({});
    await Notification.deleteMany({});
    await mongoose.disconnect();
});

// Reset user documents between tests that mutate them
beforeEach(async () => {
    await User.updateMany(
        { _id: { $in: [userA._id, userB._id, userC._id] } },
        { $set: { following: [], followers: [], followersCount: 0, followingCount: 0 } }
    );
    await Notification.deleteMany({});
});

// ── Tests ──────────────────────────────────────────────────────────────────

describe('PATCH /api/users/:userId/follow', () => {

    it('TEST 1 — should follow a user and update both MongoDB documents', async () => {
        const res = await request(testApp)
            .patch(`/api/users/${userB._id}/follow`)
            .set('Authorization', `Bearer ${tokenA}`);

        expect(res.status).toBe(200);
        expect(res.body.data.action).toBe('followed');
        expect(res.body.data.isFollowing).toBe(true);

        // Verify BOTH documents in MongoDB
        const updatedA = await User.findById(userA._id);
        const updatedB = await User.findById(userB._id);

        expect(updatedA!.following.map(id => id.toString())).toContain(userB._id.toString());
        expect(updatedB!.followers.map(id => id.toString())).toContain(userA._id.toString());
        expect(updatedA!.followingCount).toBe(1);
        expect(updatedB!.followersCount).toBe(1);
    });

    it('TEST 2 — should unfollow and remove from both MongoDB documents', async () => {
        // Setup: A follows B first
        await User.findByIdAndUpdate(userA._id, {
            $addToSet: { following: userB._id },
            $inc: { followingCount: 1 },
        });
        await User.findByIdAndUpdate(userB._id, {
            $addToSet: { followers: userA._id },
            $inc: { followersCount: 1 },
        });

        const res = await request(testApp)
            .patch(`/api/users/${userB._id}/follow`)
            .set('Authorization', `Bearer ${tokenA}`);

        expect(res.status).toBe(200);
        expect(res.body.data.action).toBe('unfollowed');
        expect(res.body.data.isFollowing).toBe(false);

        const updatedA = await User.findById(userA._id);
        const updatedB = await User.findById(userB._id);

        expect(updatedA!.following.map(id => id.toString())).not.toContain(userB._id.toString());
        expect(updatedB!.followers.map(id => id.toString())).not.toContain(userA._id.toString());
        expect(updatedA!.followingCount).toBe(0);
        expect(updatedB!.followersCount).toBe(0);
    });

    it('TEST 3 — should return 400 when trying to follow yourself', async () => {
        const res = await request(testApp)
            .patch(`/api/users/${userA._id}/follow`)
            .set('Authorization', `Bearer ${tokenA}`);

        expect(res.status).toBe(400);
        expect(res.body.error ?? res.body.message).toMatch(/cannot follow yourself/i);
    });

    it('TEST 4 — double-click protection: $addToSet prevents duplicate follow entries', async () => {
        // Simulate two simultaneous follow requests
        const [res1, res2] = await Promise.all([
            request(testApp)
                .patch(`/api/users/${userB._id}/follow`)
                .set('Authorization', `Bearer ${tokenA}`),
            request(testApp)
                .patch(`/api/users/${userB._id}/follow`)
                .set('Authorization', `Bearer ${tokenA}`),
        ]);

        // At least one should succeed; fetch final DB state
        const updatedB = await User.findById(userB._id);
        const followerEntries = updatedB!.followers.filter(
            id => id.toString() === userA._id.toString()
        );

        // $addToSet guarantees at most one entry regardless of race
        expect(followerEntries.length).toBeLessThanOrEqual(1);
    });

    it('TEST 5 — GET /api/users should return correct isFollowing flag per user', async () => {
        // Setup: A follows B
        await request(testApp)
            .patch(`/api/users/${userB._id}/follow`)
            .set('Authorization', `Bearer ${tokenA}`);

        const res = await request(testApp)
            .get('/api/users')
            .set('Authorization', `Bearer ${tokenA}`);

        expect(res.status).toBe(200);

        const users: any[] = res.body.data ?? res.body;
        const bInResponse = users.find((u: any) => u._id === userB._id.toString());
        const cInResponse = users.find((u: any) => u._id === userC._id.toString());

        expect(bInResponse).toBeDefined();
        expect(cInResponse).toBeDefined();
        expect(bInResponse.isFollowing).toBe(true);   // A follows B ✓
        expect(cInResponse.isFollowing).toBe(false);  // A doesn't follow C ✓
    });

    it('TEST 6 — should create a follow notification in MongoDB for target user', async () => {
        await request(testApp)
            .patch(`/api/users/${userB._id}/follow`)
            .set('Authorization', `Bearer ${tokenA}`);

        // Give fire-and-forget notification time to write
        await new Promise(r => setTimeout(r, 100));

        const notif = await Notification.findOne({
            recipient: userB._id,
            type: 'follow',
            actor: userA._id,
        });

        expect(notif).not.toBeNull();
        expect(notif!.content).toMatch(/following/i);
    });
});
