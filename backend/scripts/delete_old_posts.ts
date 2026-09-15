import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/filmcraft';

async function run() {
  await mongoose.connect(MONGO_URI, { socketTimeoutMS: 30000 });
  console.log('Connected to MongoDB.');

  const { Post } = await import('../src/models/Post.js');
  
  // Start of today in local time or UTC? Let's use 24 hours ago just to be safe,
  // or a proper start of today.
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const oldPosts = await Post.find({ createdAt: { $lt: startOfToday } });
  
  console.log(`Found ${oldPosts.length} posts created before today.`);

  const mediaIdsToDelete: string[] = [];
  oldPosts.forEach(post => {
    if (post.media && Array.isArray(post.media)) {
      post.media.forEach(m => {
        if (m.gridfsId) mediaIdsToDelete.push(m.gridfsId);
        if (m.thumbnailGridfsId) mediaIdsToDelete.push(m.thumbnailGridfsId);
      });
    }
  });

  if (mediaIdsToDelete.length > 0) {
    const db = mongoose.connection.db;
    if (db) {
      await db.collection('fs.files').deleteMany({
        _id: { $in: mediaIdsToDelete.map(id => new mongoose.Types.ObjectId(id)) }
      });
      await db.collection('fs.chunks').deleteMany({
        files_id: { $in: mediaIdsToDelete.map(id => new mongoose.Types.ObjectId(id)) }
      });
      console.log(`Deleted ${mediaIdsToDelete.length} media files and chunks from GridFS.`);
    }
  }

  const result = await Post.deleteMany({ createdAt: { $lt: startOfToday } });
  console.log(`Deleted ${result.deletedCount} posts.`);

  await mongoose.disconnect();
  process.exit(0);
}

run().catch(console.error);
