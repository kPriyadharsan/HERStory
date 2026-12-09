import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase, redactMongoUri } from './config/db.js';
import { Asset } from './models/Asset.js';
import { Experience } from './models/Experience.js';
import { User } from './models/User.js';
import { createApp } from './app.js';

async function startServer() {
  await connectDatabase();
  await Promise.all([User.init(), Experience.init(), Asset.init()]);

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(
      `[server] OurStory Studio API listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });

  server.on('error', async (err) => {
    console.error('[server] HTTP server error:', err?.message || err);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });

  const shutdown = async (signal) => {
    console.log(`[server] ${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase().catch(() => {});
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[server] Fatal startup error:', redactMongoUri(err?.message || String(err)));
  process.exit(1);
});
