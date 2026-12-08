import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import { initStore } from './db/store.js';
import { api, chatHandler } from './routes.js';
import { engineInfo } from './ai/engine.js';

const app = express();
app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.use('/api', api);
// Legacy alias from the original design document.
app.post('/chat', (req, res, next) => Promise.resolve(chatHandler(req, res)).catch(next));

// Serve the built React app in production; otherwise show a friendly root.
const hasClient = fs.existsSync(path.join(config.clientDist, 'index.html'));
if (hasClient) {
  app.use(express.static(config.clientDist, { index: false, maxAge: '1h' }));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(config.clientDist, 'index.html')));
} else {
  app.get('/', (req, res) => res.json({
    name: 'BYRA API',
    message: 'BYRA backend is running. Start the client with `npm run dev` from the project root.',
    health: '/api/health',
  }));
}

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Central error handler.
app.use((err, req, res, _next) => {
  const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
  if (status >= 500) console.error('[error]', err);
  if (res.headersSent) return res.end();
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on the server.' : err.message });
});

await initStore();
app.listen(config.port, () => {
  const e = engineInfo();
  console.log(`\n  ◆ BYRA API  →  http://localhost:${config.port}`);
  console.log(`  ◆ AI engine →  ${e.mode === 'live' ? `${e.model} via ${e.provider}` : 'offline demo engine (set OPENAI_API_KEY for live AI)'}\n`);
});
