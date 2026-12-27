import { Router } from 'express';

import { isDatabaseConnected } from '../../config/database.js';

export const healthRouter = Router();

healthRouter.get('/', (req, res) => {
  const connected = isDatabaseConnected();
  res.status(connected ? 200 : 503).json({
    success: connected,
    message: connected ? 'Service is healthy' : 'Database is unavailable',
    data: { database: connected ? 'connected' : 'disconnected' },
  });
});
