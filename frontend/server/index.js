const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;
const FASTAPI_URL = process.env.FASTAPI_URL || 'http://localhost:8000';

// Allow requests from the Vite dev server
app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }));

// Proxy all /api/* to the FastAPI backend
// http-proxy-middleware handles multipart form-data streaming natively
app.use(
  '/api',
  createProxyMiddleware({
    target: FASTAPI_URL,
    changeOrigin: true,
    on: {
      error: (err, req, res) => {
        console.error('[FluentFeed proxy] Error:', err.message);
        if (!res.headersSent) {
          res.status(502).json({
            message: 'The evaluation service is temporarily unavailable. Please try again shortly.',
          });
        }
      },
    },
  })
);

app.listen(PORT, () => {
  console.log(`[FluentFeed proxy] Listening on :${PORT} → ${FASTAPI_URL}`);
});
