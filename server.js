const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const DIST_DIR = path.join(__dirname, 'dist');

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mode: 'expo-universal' });
});

app.post('/api/ai/chat', async (req, res) => {
  const { message, systemPrompt } = req.body || {};
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message is required' });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      reply: null,
      fallback: true
    });
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt || 'Kamu adalah asisten kasir.' },
          { role: 'user', content: message }
        ],
        temperature: 0.7,
        max_tokens: 1200
      })
    });

    const data = await response.json();
    if (data.choices && data.choices.length > 0) {
      return res.json({ reply: data.choices[0].message.content });
    }
    return res.status(502).json({ error: 'AI tidak merespon.' });
  } catch (error) {
    console.error('AI Proxy Error:', error);
    return res.status(500).json({ error: 'Gagal menghubungi server AI.' });
  }
});

app.get('/service-worker.js', (_req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.send(`self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((name) => caches.delete(name)));
      } catch (_) {}
      try {
        await self.registration.unregister();
      } catch (_) {}
    })()
  );
});
`);
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api/')) {
      if (path.extname(req.path)) {
        return res.status(404).send('Not found');
      }
      return res.sendFile(path.join(DIST_DIR, 'index.html'));
    }
    next();
  });
} else {
  app.get('/', (_req, res) => {
    res.status(503).send('Expo Web bundle not built yet. Run npm run build first.');
  });
}

app.listen(PORT, HOST, () => {
  console.log(`ISZI Expo Web & API server running on http://${HOST}:${PORT}`);
});
