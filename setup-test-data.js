/**
 * Setup test data - Direct MongoDB insertion
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

async function setupTestData() {
  try {
    console.log('🔧 Setting up test data...\n');
    
    // Connect to MongoDB
    await mongoose.connect('mongodb://localhost:27017/filmcraft');
    
    const db = mongoose.connection.db;
    console.log('✅ Connected to MongoDB\n');

    // Hash password
    const hashedPassword = await bcrypt.hash('DemoPass123!', 10);

    // Create test user
    const usersCollection = db.collection('users');
    
    const existingUser = await usersCollection.findOne({ email: 'demo@filmcraft.local' });
    
    let userId;
    if (!existingUser) {
      console.log('👤 Creating test user...');
      const result = await usersCollection.insertOne({
        email: 'demo@filmcraft.local',
        password: hashedPassword,
        firstName: 'Demo',
        lastName: 'Filmmaker',
        username: 'demofilmmaker',
        bio: 'Testing FilmCraft social media platform',
        roles: ['filmmaker'],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      userId = result.insertedId;
      console.log(`   ✅ Created: demo@filmcraft.local\n`);
    } else {
      userId = existingUser._id;
      console.log(`✅ Test user exists: demo@filmcraft.local\n`);
    }

    // Clear and create posts
    const postsCollection = db.collection('posts');
    await postsCollection.deleteMany({ author: userId });
    
    console.log('📝 Creating sample posts...');
    const samplePosts = [
      {
        author: userId,
        content: '🎬 Just finished editing my latest short film! Excited to share the cinematography journey with everyone.',
        media: [],
        likes: [],
        comments: [],
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      },
      {
        author: userId,
        content: 'Pro tips for shooting cinematic footage on a budget:\n1. Use natural lighting\n2. Invest in stabilization equipment\n3. Learn color grading\n4. Master composition first',
        media: [],
        likes: [],
        comments: [],
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      },
      {
        author: userId,
        content: 'Golden hour shooting is everything! The soft warm light creates beautiful mood for storytelling. Nature\'s free lighting kit.',
        media: [],
        likes: [],
        comments: [],
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      },
      {
        author: userId,
        content: 'Who else spends more time on color grading than actual shooting? 😅 #FilmCraft #ColorGrading #Cinematography',
        media: [],
        likes: [],
        comments: [],
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
    ];

    const result = await postsCollection.insertMany(samplePosts);
    console.log(`   ✅ Created ${result.insertedIds.length} sample posts\n`);

    // Display created posts
    console.log('📋 Sample posts:');
    samplePosts.forEach((post, idx) => {
      const content = post.content.substring(0, 60).replace(/\n/g, ' ');
      console.log(`   ${idx + 1}. "${content}${content.length >= 60 ? '...' : ''}"`);
    });

    console.log('\n✨ Test data setup complete!\n');
    console.log('🔑 Login with these credentials:');
    console.log('   Email: demo@filmcraft.local');
    console.log('   Password: DemoPass123!\n');

    console.log('🌐 Access the app:');
    console.log('   1. Open: http://localhost:5173/login');
    console.log('   2. Login with credentials above');
    console.log('   3. Go to: http://localhost:5173/feed');
    console.log('   4. Upload photos/videos or like posts\n');

    await mongoose.connection.close();
    console.log('✅ Database setup complete!');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

setupTestData();
