import { Post } from '../models/Post.js';
import { User } from '../models/User.js';
import { Types } from 'mongoose';

export class PostService {
  static async createPost(authorId: string, content: string, media: any[] = [], projectId?: string) {
    const post = new Post({
      author: new Types.ObjectId(authorId),
      content,
      media,
      project: projectId ? new Types.ObjectId(projectId) : undefined,
    });

    await post.save();
    await post.populate('author');
    return post;
  }

  static async getPostById(postId: string) {
    return await Post.findById(postId).populate('author').populate('comments.author');
  }

  static async getFeed(userId: string, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const user = await User.findById(userId);

    // Get posts from users they follow
    const followingIds = user?.following || [];
    followingIds.push(new Types.ObjectId(userId)); // Include own posts

    const posts = await Post.find({
      author: { $in: followingIds },
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author');

    return posts;
  }

  static async likePost(postId: string, userId: string) {
    const post = await Post.findByIdAndUpdate(
      postId,
      { $addToSet: { likes: new Types.ObjectId(userId) } },
      { new: true }
    );
    return post;
  }

  static async unlikePost(postId: string, userId: string) {
    const post = await Post.findByIdAndUpdate(
      postId,
      { $pull: { likes: new Types.ObjectId(userId) } },
      { new: true }
    );
    return post;
  }

  static async addComment(postId: string, userId: string, content: string) {
    const post = await Post.findByIdAndUpdate(
      postId,
      {
        $push: {
          comments: {
            author: new Types.ObjectId(userId),
            content,
            createdAt: new Date(),
          },
        },
      },
      { new: true }
    );
    return post;
  }
}
