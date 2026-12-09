import { env } from '../config/env.js';
import { getDatabaseStatus } from '../config/db.js';

export function getHealth(_req, res) {
  const database = getDatabaseStatus();
  const isHealthy = database.connected;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    data: {
      status: isHealthy ? 'ok' : 'degraded',
      service: 'ourstory-studio-api',
      environment: env.nodeEnv,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      database,
    },
  });
}
