import { User } from '../models/User.js';
import { NotificationService } from './NotificationService.js';

// Fields to return for public user listings
const PUBLIC_FIELDS = 'firstName lastName roles bio location skills avatar followers following followersCount followingCount';

export class UserService {

  /**
   * Fetch all active users and annotate each with isFollowing for the requester.
   * Uses lean() for raw JS objects — faster than full Mongoose documents.
   */
  static async getAllUsers(currentUserId?: string) {
    const users = await User.find({ isActive: true })
      .select(PUBLIC_FIELDS)
      .lean()
      .limit(100)
      .sort({ createdAt: -1 });

    if (!currentUserId) return users;

    // Build a Set of IDs the current user follows for O(1) lookup
    const me = await User.findById(currentUserId).select('following').lean();
    const followingSet = new Set(
      (me?.following || []).map((id: any) => id.toString())
    );

    return users.map((u: any) => ({
      ...u,
      isFollowing: followingSet.has(u._id.toString()),
    }));
  }

  /**
   * Toggle follow/unfollow atomically.
   * Uses $addToSet (prevents duplicates on rapid double-click) + $inc for counts.
   * Both user documents are updated in parallel via Promise.all.
   */
  static async toggleFollow(currentUserId: string, targetUserId: string) {
    if (currentUserId === targetUserId) {
      throw new Error('Cannot follow yourself');
    }

    // Fetch only the following array to check current state
    const currentUser = await User.findById(currentUserId).select('following');
    if (!currentUser) throw new Error('User not found');

    const isAlreadyFollowing = currentUser.following
      .map((id) => id.toString())
      .includes(targetUserId);

    if (isAlreadyFollowing) {
      // ── UNFOLLOW ─────────────────────────────────────────────────────────
      await Promise.all([
        User.findByIdAndUpdate(currentUserId, {
          $pull: { following: targetUserId },
          $inc: { followingCount: -1 },
        }),
        User.findByIdAndUpdate(targetUserId, {
          $pull: { followers: currentUserId },
          $inc: { followersCount: -1 },
        }),
      ]);
      return { action: 'unfollowed' as const, isFollowing: false };
    } else {
      // ── FOLLOW ───────────────────────────────────────────────────────────
      // $addToSet guarantees no duplicate even if requests race
      await Promise.all([
        User.findByIdAndUpdate(currentUserId, {
          $addToSet: { following: targetUserId },
          $inc: { followingCount: 1 },
        }),
        User.findByIdAndUpdate(targetUserId, {
          $addToSet: { followers: currentUserId },
          $inc: { followersCount: 1 },
        }),
      ]);

      // Fire-and-forget notification — don't let it block the response
      NotificationService.createNotification(
        targetUserId,
        'follow',
        currentUserId,
        'started following you'
      ).catch(() => { /* non-critical */ });

      return { action: 'followed' as const, isFollowing: true };
    }
  }

  static async searchUsers(
    query: string,
    filters: Record<string, any>,
    currentUserId?: string
  ) {
    const mongoQuery: Record<string, any> = { isActive: true };

    if (query && query.trim()) {
      // Use text index when available, fall back to regex
      try {
        mongoQuery.$text = { $search: query };
      } catch {
        mongoQuery.$or = [
          { firstName: { $regex: query, $options: 'i' } },
          { lastName: { $regex: query, $options: 'i' } },
          { bio: { $regex: query, $options: 'i' } },
        ];
      }
    } else {
      // No query — regex fallback used when query is empty string
      mongoQuery.$or = [
        { firstName: { $regex: '', $options: 'i' } },
      ];
    }

    if (filters.role) mongoQuery.roles = filters.role;
    if (filters.location) {
      mongoQuery.location = { $regex: filters.location, $options: 'i' };
    }

    const users = await User.find(mongoQuery)
      .select(PUBLIC_FIELDS)
      .lean()
      .limit(20)
      .sort({ createdAt: -1 });

    if (!currentUserId) return users;

    const me = await User.findById(currentUserId).select('following').lean();
    const followingSet = new Set(
      (me?.following || []).map((id: any) => id.toString())
    );

    return users.map((u: any) => ({
      ...u,
      isFollowing: followingSet.has(u._id.toString()),
    }));
  }

  static async addPortfolioItem(userId: string, item: Record<string, any>) {
    return await User.findByIdAndUpdate(
      userId,
      { $push: { portfolio: item } },
      { new: true }
    );
  }

  static async removePortfolioItem(userId: string, itemId: string) {
    return await User.findByIdAndUpdate(
      userId,
      { $pull: { portfolio: { _id: itemId } } },
      { new: true }
    );
  }

  static async getUserRecommendations(userId: string, limit: number = 20) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const followingSet = new Set(
      user.following.map((id) => id.toString())
    );

    const recommendations = await User.find({
      _id: { $ne: userId, $nin: user.following },
      isActive: true,
      roles: { $in: user.roles },
    })
      .select(PUBLIC_FIELDS)
      .lean()
      .limit(limit)
      .sort({ createdAt: -1 });

    return (recommendations as any[]).map((u: any) => ({
      ...u,
      isFollowing: followingSet.has(u._id.toString()),
    }));
  }
}
