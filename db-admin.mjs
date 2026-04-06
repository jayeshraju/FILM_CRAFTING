import http from 'http';
import { MongoClient } from 'mongodb';

const MONGO_URI = 'mongodb://localhost:27017';
const PORT = 8090;

const client = new MongoClient(MONGO_URI);

async function getData() {
  await client.connect();
  const adminDb = client.db().admin();
  const dbList = await adminDb.listDatabases();
  const results = {};

  for (const dbInfo of dbList.databases) {
    if (['admin', 'local', 'config'].includes(dbInfo.name)) continue;
    const db = client.db(dbInfo.name);
    const collections = await db.listCollections().toArray();
    results[dbInfo.name] = {};
    for (const col of collections) {
      const docs = await db.collection(col.name).find({}).limit(50).toArray();
      const count = await db.collection(col.name).countDocuments();
      results[dbInfo.name][col.name] = { count, docs };
    }
  }
  return results;
}

function renderHtml(data) {
  const styles = `
    body { font-family: 'Segoe UI', sans-serif; background: #0d0d18; color: #e0e0f0; margin: 0; padding: 0; }
    .header { background: linear-gradient(135deg,#e8612a,#f0843d); padding: 20px 32px; }
    .header h1 { margin: 0; font-size: 24px; color: #fff; }
    .header p { margin: 4px 0 0; color: rgba(255,255,255,0.8); font-size: 14px; }
    .container { padding: 28px 32px; }
    .db-section { margin-bottom: 40px; }
    .db-title { font-size: 20px; font-weight: 700; color: #f0843d; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid rgba(255,255,255,0.1); }
    .col-title { font-size: 15px; font-weight: 600; color: #a0a8c0; margin: 20px 0 8px; display: flex; align-items: center; gap: 10px; }
    .badge { background: rgba(232,97,42,0.2); color: #f0843d; border: 1px solid rgba(232,97,42,0.4); padding: 2px 10px; border-radius: 20px; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; background: #16161f; border-radius: 10px; overflow: hidden; margin-bottom: 8px; font-size: 13px; }
    th { background: #1e1e2e; padding: 10px 14px; text-align: left; color: #7070a0; font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid rgba(255,255,255,0.07); }
    td { padding: 10px 14px; border-bottom: 1px solid rgba(255,255,255,0.04); vertical-align: top; word-break: break-all; max-width: 300px; }
    td:first-child { color: #7070a0; font-size: 12px; width: 80px; }
    tr:hover td { background: rgba(255,255,255,0.02); }
    .empty { color: #5a5a72; font-style: italic; padding: 20px; text-align: center; }
    .refresh { float: right; background: rgba(232,97,42,0.15); color: #f0843d; border: 1px solid rgba(232,97,42,0.4); padding: 6px 16px; border-radius: 20px; cursor: pointer; font-size: 13px; text-decoration: none; }
    .refresh:hover { background: rgba(232,97,42,0.3); }
  `;

  let body = '';
  for (const [dbName, collections] of Object.entries(data)) {
    body += `<div class="db-section"><div class="db-title">🗄️ ${dbName}</div>`;
    for (const [colName, info] of Object.entries(collections)) {
      const { count, docs } = info;
      body += `<div class="col-title">📁 ${colName} <span class="badge">${count} documents</span></div>`;
      if (docs.length === 0) {
        body += `<div class="empty">No documents yet</div>`;
      } else {
        // Get all unique keys from first few docs
        const keys = [...new Set(docs.flatMap(d => Object.keys(d)))].slice(0, 8);
        body += `<table><thead><tr><th>#</th>${keys.map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>`;
        docs.slice(0, 20).forEach((doc, i) => {
          body += `<tr><td>${i + 1}</td>${keys.map(k => {
            const v = doc[k];
            if (v === undefined || v === null) return `<td style="color:#5a5a72">—</td>`;
            const str = typeof v === 'object' ? JSON.stringify(v).slice(0, 80) : String(v).slice(0, 80);
            return `<td>${str}</td>`;
          }).join('')}</tr>`;
        });
        body += `</tbody></table>`;
        if (count > 20) body += `<p style="color:#5a5a72;font-size:12px;margin:4px 0 0">Showing 20 of ${count} documents</p>`;
      }
    }
    body += `</div>`;
  }

  if (!body) body = `<div class="empty" style="padding:60px">No databases found. Start using the app to populate data.</div>`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>FilmCraft DB Admin</title><style>${styles}</style></head>
  <body>
    <div class="header">
      <h1>🎬 FilmCraft — Database Admin</h1>
      <p>MongoDB @ localhost:27017 &nbsp;·&nbsp; <a href="/" class="refresh" style="color:#fff;text-decoration:none">↻ Refresh</a></p>
    </div>
    <div class="container">${body}</div>
  </body></html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const data = await getData();
    const html = renderHtml(data);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end(`Error: ${err.message}`);
  }
});

server.listen(PORT, () => {
  console.log(`✓ DB Admin UI running at http://localhost:${PORT}`);
});
