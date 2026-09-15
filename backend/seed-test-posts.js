/**
 * Seed test posts to database for development
 */

const mongoose = require('mongoose');
const Post = require('./backend/src/models/Post').default;

async function seedPosts() {
  try {
    await mongoose.connect('mongodb://localhost:27017/filmcraft', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('🌱 Seeding test posts...\n');

    // Create a test user ID (use existing or create one)
    const testUserId = new mongoose.Types.ObjectId();

    const testPosts = [
      {
        author: testUserId,
        content: 'Just finished editing my first short film! Excited to share it with the community.',
        media: [],
        likes: [],
        comments: [],
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
      },
      {
        author: testUserId,
        content: 'Tips for shooting great cinematic footage on a budget 🎬',
        media: [],
        likes: [],
        comments: [],
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
      },
      {
        author: testUserId,
        content: 'Working on color grading for my latest project. The golden hour light is perfect today!',
        media: [],
        likes: [],
        comments: [],
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
      },
    ];

    const created = await Post.insertMany(testPosts);
    console.log(`✅ Created ${created.length} test posts`);
    console.log('\nTest posts:');
    created.forEach((post, idx) => {
      console.log(`  ${idx + 1}. "${post.content.substring(0, 50)}..."`);
    });

    await mongoose.connection.close();
    console.log('\n✨ Seeding complete!');
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  }
}

seedPosts();
