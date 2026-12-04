require('dotenv').config({ quiet: true });

const fs = require('fs');
const express = require('express');
const { parseArgs } = require('./cli');
const db = require('./db');

const { host, port, photosDir } = parseArgs();

// Директорію для фото створюємо, якщо її ще немає
fs.mkdirSync(photosDir, { recursive: true });

const app = express();

app.get('/health', async (req, res) => {
  try {
    await db.one('SELECT 1 AS ok');
    res.json({ status: 'ok', database: 'up' });
  } catch {
    res.status(503).json({ status: 'error', database: 'down' });
  }
});

app.listen(port, host, () => {
  console.log(`Server: http://${host}:${port}`);
  console.log(`Photos: ${photosDir}`);
});
