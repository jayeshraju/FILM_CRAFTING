/**
 * FilmCraft — Database Cleanup Script
 *
 * Removes all test data from MongoDB and clears OS temp files.
 *
 * Usage:
 *   npm run cleanup          → live deletion
 *   npm run cleanup:dry      → preview only (DRY_RUN=true)
 *
 * Test user detection patterns:
 *   - email  : contains 'test', 'temp', '__test__', '@test.'
 *   - username/firstName/lastName : starts with 'testuser_', 'jest_', 'test_'
 *   - OR: { isTestAccount: true } flag set during seeding
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import os from 'os';
import path from 'path';

dotenv.config();

// ── Step 1 — Connect ───────────────────────────────────────────────────────
const MONGO_URI =
  process.env.MONGODB_URI ||
  process.env.MONGO_URI ||
  'mongodb://localhost:27017/filmcraft';

const DRY_RUN = process.env.DRY_RUN === 'true';

// ── Model imports (after dotenv so env is available) ─────────────────────
// Import lazily so the script works standalone without a running server
const { User }         = await import('../src/models/User.js');
const { Post }         = await import('../src/models/Post.js');
const { Chat }         = await import('../src/models/Chat.js');
const { Message }      = await import('../src/models/Message.js');
const { Notification } = await import('../src/models/Notification.js');
const { Task }         = await import('../src/models/Task.js');
const { MediaChunk }   = await import('../src/models/MediaChunk.js');

// ── Connect ────────────────────────────────────────────────────────────────
await mongoose.connect(MONGO_URI, { socketTimeoutMS: 30000 });
console.log(`\n🎬 FilmCraft Cleanup ${DRY_RUN ? '(DRY RUN — no writes)' : '(LIVE MODE)'}`);
console.log(`✓ Connected to MongoDB: ${mongoose.connection.db!.databaseName}\n`);

// ── Step 2 — Find test users ───────────────────────────────────────────────
const testUsers = await User.find({
  $or: [
    { email:      { $regex: /test|temp|__test__|@test\./i } },
    { username:   { $regex: /^testuser_|^jest_|^test_/i  } },
    { firstName:  { $regex: /^test|^jest/i               } },
    { lastName:   { $regex: /^test|^jest/i               } },
    // Users created in last 24h that are explicitly flagged as test accounts
    {
      createdAt: { $gt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      isTestAccount: true,
    },
  ],
});

console.log(`👥 Test users found: ${testUsers.length}`);
testUsers.forEach(u => {
  console.log(`   → ${(u as any).email ?? '(no email)'} (${u._id})`);
});

const testUserIds = testUsers.map(u => u._id);

// ── Step 2a — Count what will be deleted (always runs) ────────────────────
const [
  mediaCount,
  postCount,
  chunkCount,
  chatCount,
  messageCount,
  notifCount,
  taskCount,
] = await Promise.all([
  // GridFS has no separate Media model — count fs.files owned by test users
  mongoose.connection.db!.collection('fs.files').countDocuments({
    'metadata.uploadedBy': { $in: testUserIds.map(id => id.toString()) }
  }),
  Post.countDocuments({ author: { $in: testUserIds } }),
  MediaChunk.countDocuments({}),
  Chat.countDocuments({ participants: { $in: testUserIds } }),
  Message.countDocuments({ sender: { $in: testUserIds } }),
  Notification.countDocuments({
    $or: [
      { recipient: { $in: testUserIds } },
      { actor:     { $in: testUserIds } },
    ],
  }),
  Task.countDocuments({
    $or: [
      { assignee:  { $in: testUserIds } },
      { createdBy: { $in: testUserIds } },
    ],
  }),
]);

console.log('\n📊 Documents to be deleted:');
console.log(`   ${'users'.padEnd(14)}: ${testUserIds.length}`);
console.log(`   ${'posts'.padEnd(14)}: ${postCount}`);
console.log(`   ${'gridfs_files'.padEnd(14)}: ${mediaCount}`);
console.log(`   ${'chunks'.padEnd(14)}: ${chunkCount}`);
console.log(`   ${'chats'.padEnd(14)}: ${chatCount}`);
console.log(`   ${'messages'.padEnd(14)}: ${messageCount}`);
console.log(`   ${'notifications'.padEnd(14)}: ${notifCount}`);
console.log(`   ${'tasks'.padEnd(14)}: ${taskCount}`);

// ── Step 3 — Orphaned GridFS files ────────────────────────────────────────
let orphanGFSCount = 0;
try {
  const referencedIds = await Post.distinct('media.gridfsId');
  orphanGFSCount = await mongoose.connection.db!.collection('fs.files').countDocuments({
    _id:        { $nin: referencedIds },
    uploadDate: { $lt: new Date(Date.now() - 60 * 60 * 1000) }, // older than 1 hour
  });
  console.log(`   ${'orphan_gfs'.padEnd(14)}: ${orphanGFSCount}`);
} catch { /* GridFS bucket may not exist yet */ }

if (DRY_RUN) {
  console.log('\n⚠️  DRY RUN complete — no data was deleted.');
  console.log('    Rerun without DRY_RUN=true to execute deletions.\n');
  cleanTempFiles(true);
  await mongoose.disconnect();
  process.exit(0);
}

// ── Step 4 (Live mode) — Delete in correct order ──────────────────────────
// Order matters: delete dependent documents before users to avoid orphans.
console.log('\n🗑  Deleting test data...');

const deletedMedia    = await mongoose.connection.db!.collection('fs.files').deleteMany({
  'metadata.uploadedBy': { $in: testUserIds.map(id => id.toString()) }
});
const deletedChunks   = await MediaChunk.deleteMany({}); // clear ALL stuck chunks
const deletedPosts    = await Post.deleteMany({ author: { $in: testUserIds } });
const deletedChats    = await Chat.deleteMany({ participants: { $in: testUserIds } });
const deletedMessages = await Message.deleteMany({ sender: { $in: testUserIds } });
const deletedNotifs   = await Notification.deleteMany({
  $or: [
    { recipient: { $in: testUserIds } },
    { actor:     { $in: testUserIds } },
  ],
});
const deletedTasks    = await Task.deleteMany({
  $or: [
    { assignee:  { $in: testUserIds } },
    { createdBy: { $in: testUserIds } },
  ],
});

// Delete orphaned GridFS chunks (fs.chunks for deleted fs.files)
try {
  const referencedIds = await Post.distinct('media.gridfsId');
  const cutoff = new Date(Date.now() - 60 * 60 * 1000);
  const orphanDocs = await mongoose.connection.db!.collection('fs.files').find({
    _id: { $nin: referencedIds }, uploadDate: { $lt: cutoff },
  }).toArray();
  if (orphanDocs.length > 0) {
    const orphanIds = orphanDocs.map(d => d._id);
    await mongoose.connection.db!.collection('fs.files').deleteMany({ _id: { $in: orphanIds } });
    await mongoose.connection.db!.collection('fs.chunks').deleteMany({ files_id: { $in: orphanIds } });
    console.log(`   ${'orphan_gfs'.padEnd(14)}: ${orphanIds.length}`);
  }
} catch { /* non-fatal */ }

// Delete users LAST
const deletedUsers = await User.deleteMany({ _id: { $in: testUserIds } });

console.log('\n✅ Deleted:');
console.log({
  users:         deletedUsers.deletedCount,
  posts:         deletedPosts.deletedCount,
  gridfs_files:  deletedMedia.deletedCount,
  chunks:        deletedChunks.deletedCount,
  chats:         deletedChats.deletedCount,
  messages:      deletedMessages.deletedCount,
  notifications: deletedNotifs.deletedCount,
  tasks:         deletedTasks.deletedCount,
});

// ── Step 5 — Node require cache (CJS only — no-op in ESM) ─────────────────
// This project uses "type": "module", so require.cache does not exist.
// In a CJS project you would do:
//   Object.keys(require.cache).forEach(key => { ... delete require.cache[key] })
console.log('\n(require.cache clear skipped — ESM project)');

// ── Step 6 — Rebuild MongoDB indexes ──────────────────────────────────────
console.log('\n🔧 Rebuilding indexes...');
for (const col of ['users', 'posts', 'fs.files']) {
  try {
    await mongoose.connection.db!.command({ reIndex: col });
    console.log(`   ✓ ${col}`);
  } catch { /* collection may not exist */ }
}

// ── Step 7 — DB health after cleanup ──────────────────────────────────────
const [finalUsers, finalPosts, finalMedia] = await Promise.all([
  User.countDocuments(),
  Post.countDocuments(),
  mongoose.connection.db!.collection('fs.files').countDocuments(),
]);

console.log('\n📈 DB health after cleanup:');
console.log({ userCount: finalUsers, postCount: finalPosts, gridfsFileCount: finalMedia });
console.log('\n✓ Cleanup complete.');

// ── Step 4 — Clear OS temp files ──────────────────────────────────────────
cleanTempFiles();

await mongoose.disconnect();

// ── Helper: clear temp files from both OS tmpdir and filmcraft-media subdir ─
function cleanTempFiles(dryRun = false) {
  // Pattern 1: OS tmpdir root — UUID-named mp4/jpg/webp files
  const rootTmp = os.tmpdir();
  const rootMatches = fs.readdirSync(rootTmp).filter(f =>
    f.startsWith('filmcraft_') ||
    /^[0-9a-f-]{36}\.(mp4|jpg|jpeg|webp)$/.test(f)
  );

  // Pattern 2: filmcraft-media subdir — ffmpeg input/output/thumb files
  const fcTmp = path.join(rootTmp, 'filmcraft-media');
  let fcMatches: string[] = [];
  try {
    fcMatches = fs.readdirSync(fcTmp).filter(f =>
      f.startsWith('input-') || f.startsWith('output-') || f.startsWith('thumb-')
    );
  } catch { /* dir may not exist */ }

  const total = rootMatches.length + fcMatches.length;
  console.log(`\n🗂  Temp files found: ${total}`);

  if (dryRun) {
    rootMatches.forEach(f => console.log(`   (dry) ${path.join(rootTmp, f)}`));
    fcMatches.forEach(f => console.log(`   (dry) ${path.join(fcTmp, f)}`));
    return;
  }

  rootMatches.forEach(f => {
    try { fs.unlinkSync(path.join(rootTmp, f)); } catch { }
  });
  fcMatches.forEach(f => {
    try { fs.unlinkSync(path.join(fcTmp, f)); } catch { }
  });

  if (total > 0) {
    console.log(`   ✓ Cleared ${total} temp files from ${rootTmp}`);
  }
}
