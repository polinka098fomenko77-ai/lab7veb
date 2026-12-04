require('dotenv').config({ quiet: true });

const fs = require('fs');
const path = require('path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');
const { parseArgs } = require('./cli');
const db = require('./db');
const formsRouter = require('./routes/forms');
const { createItemsRouter } = require('./routes/items');
const searchRouter = require('./routes/search');
const { methodNotAllowed, notFound, errorHandler } = require('./errors');

const { host, port, photosDir } = parseArgs();

// Директорію для фото створюємо, якщо її ще немає
fs.mkdirSync(photosDir, { recursive: true });

const app = express();

const openapi = YAML.parse(fs.readFileSync(path.join(__dirname, '..', 'openapi.yaml'), 'utf8'));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi));

app.use(formsRouter);
app.use('/items', createItemsRouter(photosDir));
app.use(searchRouter);

app.route('/health').get(async (req, res) => {
  try {
    await db.one('SELECT 1 AS ok');
    res.json({ status: 'ok', database: 'up' });
  } catch {
    res.status(503).json({ status: 'error', database: 'down' });
  }
}).all(methodNotAllowed(['GET', 'HEAD']));

app.use(notFound);
app.use(errorHandler);

app.listen(port, host, () => {
  console.log(`Server: http://${host}:${port}`);
  console.log(`Photos: ${photosDir}`);
});
