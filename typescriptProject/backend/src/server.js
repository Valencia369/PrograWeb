const fs = require('node:fs');
const path = require('node:path');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const { createDatabase } = require('./db');
const { createApp, parseAllowedOrigins } = require('./app');

const PORT = process.env.PORT || 8080;
const allowedOrigins = parseAllowedOrigins(process.env.CORS_ORIGIN);
const store = createDatabase();
const app = createApp(store);

app.listen(PORT, () => {
  console.log(`WebSlides API REST escuchando en http://localhost:${PORT}`);
  console.log(`CORS permitido únicamente para: ${allowedOrigins.join(', ')}`);
  console.log(`Healthcheck: http://localhost:${PORT}/api/health`);
});
