#!/usr/bin/env node

/**
 * FilmCraft API Endpoint Testing - Corrected
 * Tests 34+ endpoints with proper parameter formats
 */

const http = require('http');
const API_BASE = 'http://localhost:5000/api';
const ROOT_BASE = 'http://localhost:5000';

let passed = 0, failed = 0;
let token = null, userId = null, postId = null, projectId = null, chatId = null;

const colors = { green: '\x1b[32m', red: '\x1b[31m', reset: '\x1b[0m', blue: '\x1b[36m' };

function req(method, path, body = null, tok = null, base = API_BASE) {
  return new Promise((resolve) => {
    const url = new URL(base + path);
    const opts = { hostname: url.hostname, port: url.port || 80, path: url.pathname + url.search, method, headers: { 'Content-Type': 'application/json' } };
    if (tok) opts.headers.Authorization = `Bearer ${tok}`;
    if (body) opts.headers['Content-Length'] = Buffer.byteLength(JSON.stringify(body));
    const r = http.request(opts, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(d) });
        } catch { resolve({ status: res.statusCode, data: d }); }
      });
    });
    r.on('error', () => resolve({ status: 0, data: {} }));
    if (body) r.write(JSON.stringify(body));
    r.end();
  });
}

async function test(name, method, path, body = null, expect = 200, base = API_BASE) {
  const res = await req(method, path, body, token, base);
  const ok = res.status === expect;
  if (ok) {
    passed++;
    console.log(`${colors.green}✓ ${name}${colors.reset}`);
  } else {
    failed++;
    console.log(`${colors.red}✗ ${name} (expected ${expect}, got ${res.status})${colors.reset}`);
  }
  return res;
}

(async () => {
  console.log(`\n${colors.blue}🚀 FilmCraft API Test Suite${colors.reset}\n`);

  // AUTH
  console.log(`${colors.blue}[AUTH]${colors.reset}`);
  const testEmail = `test${Math.random().toString(36).slice(2)}@filmcraft.local`;
  const testPwd = 'TestPassword123!';
  let r = await test('Register', 'POST', '/auth/register', { email: testEmail, password: testPwd, firstName: 'Test', lastName: 'User', roles: ['director'] }, 201);
  if (r.data.data?.token) { token = r.data.data.token; userId = r.data.data.user?._id || r.data.data.user?.id; }
  await test('Login', 'POST', '/auth/login', { email: testEmail, password: testPwd }, 200);
  await test('Get Me', 'GET', '/auth/me');
  await test('Health Check', 'GET', '/health', null, 200, ROOT_BASE);

  // USERS
  console.log(`\n${colors.blue}[USERS]${colors.reset}`);
  await test('Get Users', 'GET', '/users');
  if (userId) await test('Get User by ID', 'GET', `/users/${userId}`);
  await test('Update Profile', 'PUT', '/users/profile', { bio: 'Test' });
  await test('Search Users', 'GET', '/users/search?query=test');
  if (userId) {
    await test('Follow', 'POST', `/users/${userId}/follow`);
    await test('Unfollow', 'POST', `/users/${userId}/unfollow`);
  }

  // POSTS
  console.log(`\n${colors.blue}[POSTS]${colors.reset}`);
  let p = await test('Get Posts', 'GET', '/posts');
  if (p.data.data?.length > 0) postId = p.data.data[0]._id;
  await test('Get Feed', 'GET', '/posts/feed');
  let c = await test('Create Post', 'POST', '/posts', { content: 'Test' }, 201);
  if (c.data.data?._id) postId = c.data.data._id;
  if (postId) {
    await test('Get Post', 'GET', `/posts/${postId}`);
    await test('Like', 'POST', `/posts/${postId}/like`);
    await test('Unlike', 'POST', `/posts/${postId}/unlike`);
    await test('Comment', 'POST', `/posts/${postId}/comment`, { content: 'Nice!' });
    await test('Delete', 'DELETE', `/posts/${postId}`);
  }

  // PROJECTS
  console.log(`\n${colors.blue}[PROJECTS]${colors.reset}`);
  let pj = await test('Get Projects', 'GET', '/projects');
  if (pj.data.data?.length > 0) projectId = pj.data.data[0]._id;
  let cp = await test('Create Project', 'POST', '/projects', { title: 'Test', description: 'D', genre: 'Drama', status: 'planning' }, 201);
  if (cp.data.data?._id) projectId = cp.data.data._id;
  if (projectId) {
    await test('Get Project', 'GET', `/projects/${projectId}`);
    await test('Update', 'PUT', `/projects/${projectId}`, { title: 'Updated' });
    await test('Collaborate', 'POST', `/projects/${projectId}/collaborate`, { role: 'director', message: 'msg' });
  }
  await test('My Projects', 'GET', '/projects/mine');

  // CHATS
  console.log(`\n${colors.blue}[CHATS]${colors.reset}`);
  let ch = await test('Get Chats', 'GET', '/chats');
  if (ch.data.data?.length > 0) chatId = ch.data.data[0]._id;
  if (userId) {
    let nch = await test('Create Chat', 'POST', '/chats', { participantId: userId });
    if (nch.data.data?._id) chatId = nch.data.data._id;
    await test('Get Chat User', 'GET', `/chats/user/${userId}`);
  }
  if (chatId) {
    await test('Get Messages', 'GET', `/chats/${chatId}/messages`);
    await test('Send Message', 'POST', `/chats/${chatId}/messages`, { content: 'Hi' }, 201);
  }

  // NOTIFICATIONS
  console.log(`\n${colors.blue}[NOTIFICATIONS]${colors.reset}`);
  let nf = await test('Get Notifs', 'GET', '/notifications');
  if (nf.data.data?.length > 0) {
    let nid = nf.data.data[0]._id;
    await test('Mark Read', 'PATCH', `/notifications/${nid}/read`);
  }
  await test('Mark All Read', 'PATCH', '/notifications/read-all');

  // ERROR HANDLING
  console.log(`\n${colors.blue}[ERROR HANDLING]${colors.reset}`);
  await test('Invalid Endpoint', 'GET', '/invalid-xyz', null, 404);
  let ua = await req('GET', '/posts/feed', null, null);
  if (ua.status === 401) {
    passed++;
    console.log(`${colors.green}✓ Unauthorized${colors.reset}`);
  } else {
    failed++;
    console.log(`${colors.red}✗ Unauthorized${colors.reset}`);
  }

  // DELETE PROJECT
  if (projectId) await test('Delete Project', 'DELETE', `/projects/${projectId}`);

  // SUMMARY
  const total = passed + failed;
  console.log(`\n${colors.blue}════════════════════════════════════${colors.reset}`);
  console.log(`${colors.green}✓${colors.reset} Passed: ${passed}  ${colors.red}✗${colors.reset} Failed: ${failed}  Total: ${total}\n`);
  if (failed === 0) {
    console.log(`${colors.green}🎉 All endpoints passed! Ready for production.${colors.reset}\n`);
  } else {
    console.log(`${colors.red}⚠️  ${failed} endpoint(s) failed.${colors.reset}\n`);
  }

  require('fs').writeFileSync('d:\\study_files\\PROJECTS\\FILMCRAFT\\api-test-results.json', JSON.stringify({ passed, failed, total }, null, 2));
  process.exit(failed > 0 ? 1 : 0);
})();
