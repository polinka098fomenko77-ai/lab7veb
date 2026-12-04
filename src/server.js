const fs = require('fs');
const express = require('express');
const { parseArgs } = require('./cli');

const { host, port, photosDir } = parseArgs();

// Директорію для фото створюємо, якщо її ще немає
fs.mkdirSync(photosDir, { recursive: true });

const app = express();

app.listen(port, host, () => {
  console.log(`Server: http://${host}:${port}`);
  console.log(`Photos: ${photosDir}`);
});
