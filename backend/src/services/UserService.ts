import { User } from '../models/User.js';

export class UserService {
  static async searchUsers(query: string, filters: Record<string, any>) {
    const mongoQuery: Record<string, any> = {
      $or: [
        { firstName: { $regex: query, $options: 'i' } },
        { lastName: { $regex: query, $options: 'i' } },
        { bio: { $regex: query, $options: 'i' } },
      ],
    };

    if (filters.role) {
      mongoQuery.roles = filters.role;
    }
    if (filters.location) {
      mongoQuery.location = { $regex: filters.location, $options: 'i' };
    }

    return await User.find(mongoQuery).limit(20);
  }

  static async followUser(userId: string, targetUserId: string) {
    await User.findByIdAndUpdate(userId, {
      $addToSet: { following: targetUserId },
    });

    return await User.findByIdAndUpdate(
      targetUserId,
      { $addToSet: { followers: userId } },
      { new: true }
    );
  }

  static async unfollowUser(userId: string, targetUserId: string) {
    await User.findByIdAndUpdate(userId, {
      $pull: { following: targetUserId },
    });

    return await User.findByIdAndUpdate(
      targetUserId,
      { $pull: { followers: userId } },
      { new: true }
    );
  }

  static async addPortfolioItem(userId: string, item: Record<string, any>) {
    return await User.findByIdAndUpdate(
      userId,
      { $push: { portfolio: item } },
      { new: true }
    );
  }

  static async getUserRecommendations(userId: string, limit: number = 20) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Simple recommendation: find users with same roles/skills
    const recommendations = await User.find({
      _id: { $ne: userId, $nin: user.following },
      roles: { $in: user.roles },
    }).limit(limit);

    return recommendations;
  }
}
