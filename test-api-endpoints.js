#!/usr/bin/env node

/**
 * FilmCraft API Endpoint Testing Suite
 * Tests all 35+ API endpoints for deployment verification
 */

const http = require('http');
const BASE_URL = 'http://localhost:5000/api';

let testResults = {
  passed: 0,
  failed: 0,
  tests: []
};

let authToken = null;
let testUserId = null;
let testPostId = null;
let testProjectId = null;
let testChatId = null;
let testNotificationId = null;

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[36m'
};

function log(msg, color = 'reset') {
  console.log(`${colors[color]}${msg}${colors.reset}`);
}

function makeRequest(method, path, body = null, token = null, baseURL = BASE_URL) {
  return new Promise((resolve, reject) => {
    const url = new URL(baseURL + path);
    const options = {
      hostname: url.hostname,
      port: url.port || 80,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    if (body) {
      const bodyStr = JSON.stringify(body);
      options.headers['Content-Length'] = Buffer.byteLength(bodyStr);
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function testEndpoint(name, method, path, body = null, expectedStatus = 200, token = null) {
  try {
    const res = await makeRequest(method, path, body, token || authToken);
    const passed = res.status === expectedStatus;
    
    testResults.tests.push({
      name,
      method,
      path,
      status: res.status,
      expected: expectedStatus,
      passed
    });

    if (passed) {
      testResults.passed++;
      log(`✓ ${name}`, 'green');
    } else {
      testResults.failed++;
      log(`✗ ${name} - Expected ${expectedStatus}, got ${res.status}`, 'red');
    }

    return res;
  } catch (err) {
    testResults.failed++;
    testResults.tests.push({
      name,
      method,
      path,
      error: err.message,
      passed: false
    });
    log(`✗ ${name} - ${err.message}`, 'red');
    return null;
  }
}

async function runTests() {
  log('\n🚀 FilmCraft API Endpoint Testing Suite\n', 'blue');
  log('Starting comprehensive endpoint validation...', 'yellow');

  // ============================================
  // AUTH ENDPOINTS (5 endpoints)
  // ============================================
  log('\n[AUTH ENDPOINTS]', 'blue');
  
  // 1. Register
  let registerRes = await testEndpoint(
    'Register User',
    'POST',
    '/auth/register',
    {
      email: `testuser${Date.now()}@example.com`,
      password: 'TestPassword123!',
      firstName: 'Test',
      lastName: 'User',
      roles: ['director']
    },
    201
  );

  if (registerRes?.data?.data?.token) {
    authToken = registerRes.data.data.token;
    testUserId = registerRes.data.data.user?.id || registerRes.data.data.user?._id;
  }

  // 2. Login
  let loginRes = await testEndpoint(
    'Login User',
    'POST',
    '/auth/login',
    {
      email: registerRes?.data?.data?.user?.email || 'test@example.com',
      password: 'TestPassword123!'
    },
    200
  );

  if (loginRes?.data?.data?.token) {
    authToken = loginRes.data.data.token;
  }

  // 3. Get Current User
  await testEndpoint(
    'Get Current User (getMe)',
    'GET',
    '/auth/me',
    null,
    200
  );

  // 4. Health Check
  await testEndpoint(
    'Health Check',
    'GET',
    '/health',
    null,
    200,
    null  // No token needed, and it's not under /api
  );

  // ============================================
  // USER ENDPOINTS (6 endpoints)
  // ============================================
  log('\n[USER ENDPOINTS]', 'blue');

  // 5. Get All Users
  await testEndpoint(
    'Get All Users',
    'GET',
    '/users',
    null,
    200
  );

  // 6. Get User Profile
  if (testUserId) {
    await testEndpoint(
      'Get User Profile',
      'GET',
      `/users/${testUserId}`,
      null,
      200
    );
  }

  // 7. Update User Profile
  await testEndpoint(
    'Update User Profile',
    'PUT',
    '/users/profile',
    {
      firstName: 'Updated',
      bio: 'Test bio',
      location: 'FilmCity'
    },
    200
  );

  // 8. Search Users
  await testEndpoint(
    'Search Users',
    'GET',
    '/users/search?q=test',
    null,
    200
  );

  // 9. Follow User
  if (testUserId) {
    await testEndpoint(
      'Follow User',
      'POST',
      `/users/${testUserId}/follow`,
      {},
      200
    );
  }

  // 10. Unfollow User
  if (testUserId) {
    await testEndpoint(
      'Unfollow User',
      'POST',
      `/users/${testUserId}/unfollow`,
      {},
      200
    );
  }

  // ============================================
  // POST ENDPOINTS (8 endpoints)
  // ============================================
  log('\n[POST ENDPOINTS]', 'blue');

  // 11. Get All Posts
  let postsRes = await testEndpoint(
    'Get All Posts',
    'GET',
    '/posts',
    null,
    200
  );

  if (postsRes?.data?.data?.length > 0) {
    testPostId = postsRes.data.data[0]._id;
  }

  // 12. Get Feed
  await testEndpoint(
    'Get Feed',
    'GET',
    '/posts/feed',
    null,
    200
  );

  // 13. Create Post
  let createPostRes = await testEndpoint(
    'Create Post',
    'POST',
    '/posts',
    {
      content: 'Test post for deployment verification'
    },
    201
  );

  if (createPostRes?.data?.data?._id) {
    testPostId = createPostRes.data.data._id;
  }

  // 14. Get Single Post
  if (testPostId) {
    await testEndpoint(
      'Get Single Post',
      'GET',
      `/posts/${testPostId}`,
      null,
      200
    );
  }

  // 15. Like Post
  if (testPostId) {
    await testEndpoint(
      'Like Post',
      'POST',
      `/posts/${testPostId}/like`,
      {},
      200
    );
  }

  // 16. Unlike Post
  if (testPostId) {
    await testEndpoint(
      'Unlike Post',
      'POST',
      `/posts/${testPostId}/unlike`,
      {},
      200
    );
  }

  // 17. Add Comment
  if (testPostId) {
    await testEndpoint(
      'Add Comment',
      'POST',
      `/posts/${testPostId}/comment`,
      { content: 'Test comment' },
      200
    );
  }

  // 18. Delete Post
  if (testPostId) {
    await testEndpoint(
      'Delete Post',
      'DELETE',
      `/posts/${testPostId}`,
      null,
      200
    );
  }

  // ============================================
  // PROJECT ENDPOINTS (6 endpoints)
  // ============================================
  log('\n[PROJECT ENDPOINTS]', 'blue');

  // 19. Get All Projects
  let projectsRes = await testEndpoint(
    'Get All Projects',
    'GET',
    '/projects',
    null,
    200
  );

  if (projectsRes?.data?.data?.length > 0) {
    testProjectId = projectsRes.data.data[0]._id;
  }

  // 20. Create Project
  let createProjectRes = await testEndpoint(
    'Create Project',
    'POST',
    '/projects',
    {
      title: 'Test Film Project',
      description: 'A test project for deployment verification',
      genre: 'Drama',
      status: 'planning'
    },
    201
  );

  if (createProjectRes?.data?.data?._id) {
    testProjectId = createProjectRes.data.data._id;
  }

  // 21. Get Project By ID
  if (testProjectId) {
    await testEndpoint(
      'Get Project By ID',
      'GET',
      `/projects/${testProjectId}`,
      null,
      200
    );
  }

  // 22. Update Project
  if (testProjectId) {
    await testEndpoint(
      'Update Project',
      'PUT',
      `/projects/${testProjectId}`,
      {
        title: 'Updated Test Project',
        status: 'in_production'
      },
      200
    );
  }

  // 23. Request Collaboration
  if (testProjectId) {
    await testEndpoint(
      'Request Collaboration',
      'POST',
      `/projects/${testProjectId}/collaborate`,
      {
        role: 'cinematographer',
        message: 'I would like to join this project'
      },
      200
    );
  }

  // 24. Delete Project
  if (testProjectId) {
    await testEndpoint(
      'Delete Project',
      'DELETE',
      `/projects/${testProjectId}`,
      null,
      200
    );
  }

  // ============================================
  // CHAT ENDPOINTS (5 endpoints)
  // ============================================
  log('\n[CHAT ENDPOINTS]', 'blue');

  // 25. Get My Chats
  let chatsRes = await testEndpoint(
    'Get My Chats',
    'GET',
    '/chats',
    null,
    200
  );

  if (chatsRes?.data?.data?.length > 0) {
    testChatId = chatsRes.data.data[0]._id;
  }

  // 26. Create Chat
  let createChatRes = await testEndpoint(
    'Create Chat',
    'POST',
    '/chats',
    { participantId: testUserId || 'test' },
    200,
    200
  );

  if (createChatRes?.data?.data?._id) {
    testChatId = createChatRes.data.data._id;
  }

  // 27. Get Chat with User
  if (testUserId) {
    await testEndpoint(
      'Get Chat with User',
      'GET',
      `/chats/user/${testUserId}`,
      null,
      200
    );
  }

  // 28. Get Chat Messages
  if (testChatId) {
    await testEndpoint(
      'Get Chat Messages',
      'GET',
      `/chats/${testChatId}/messages`,
      null,
      200
    );
  }

  // 29. Send Message
  if (testChatId) {
    await testEndpoint(
      'Send Message',
      'POST',
      `/chats/${testChatId}/messages`,
      { content: 'Test message' },
      201,
      201
    );
  }

  // ============================================
  // NOTIFICATION ENDPOINTS (4 endpoints)
  // ============================================
  log('\n[NOTIFICATION ENDPOINTS]', 'blue');

  // 30. Get All Notifications
  let notifsRes = await testEndpoint(
    'Get All Notifications',
    'GET',
    '/notifications',
    null,
    200
  );

  if (notifsRes?.data?.data?.length > 0) {
    testNotificationId = notifsRes.data.data[0]._id;
  }

  // 31. Mark Notification as Read
  if (testNotificationId) {
    await testEndpoint(
      'Mark Notification as Read',
      'PATCH',
      `/notifications/${testNotificationId}/read`,
      {},
      200
    );
  }

  // 32. Mark All Notifications as Read
  await testEndpoint(
    'Mark All Notifications as Read',
    'PATCH',
    '/notifications/read-all',
    {},
    200
  );

  // ============================================
  // ERROR HANDLING ENDPOINTS
  // ============================================
  log('\n[ERROR HANDLING TESTS]', 'blue');

  // 33. Invalid Endpoint
  await testEndpoint(
    'Invalid Endpoint (404 Expected)',
    'GET',
    '/invalid-endpoint',
    null,
    404
  );

  // 34. Unauthorized Access (401 Expected)
  let unAuthRes = await makeRequest('GET', '/posts/feed', null, null);
  if (unAuthRes.status === 401) {
    testResults.passed++;
    log('✓ Unauthorized Access Handling', 'green');
  } else {
    testResults.failed++;
    log(`✗ Unauthorized Access - Expected 401, got ${unAuthRes.status}`, 'red');
  }
  testResults.tests.push({
    name: 'Unauthorized Access (401 Expected)',
    method: 'GET',
    path: '/posts/feed',
    status: unAuthRes.status,
    expected: 401,
    passed: unAuthRes.status === 401
  });

  // ============================================
  // SUMMARY
  // ============================================
  log('\n═══════════════════════════════════════════════════════', 'blue');
  log(`\n📊 Test Summary:\n`, 'yellow');
  log(`  ✓ Passed: ${testResults.passed}`, 'green');
  log(`  ✗ Failed: ${testResults.failed}`, testResults.failed > 0 ? 'red' : 'green');
  log(`  Total:   ${testResults.passed + testResults.failed}\n`, 'yellow');

  if (testResults.failed === 0) {
    log('🎉 All endpoints validated successfully! Ready for deployment.', 'green');
  } else {
    log('⚠️ Some endpoints failed. Please review the errors above.', 'red');
  }

  log('\n═══════════════════════════════════════════════════════\n', 'blue');

  // Save results to file
  const fs = require('fs');
  fs.writeFileSync(
    'd:\\study_files\\PROJECTS\\FILMCRAFT\\api-test-results.json',
    JSON.stringify(testResults, null, 2)
  );

  process.exit(testResults.failed > 0 ? 1 : 0);
}

// Run all tests
runTests().catch(err => {
  log(`\n❌ Test Suite Error: ${err.message}`, 'red');
  process.exit(1);
});
