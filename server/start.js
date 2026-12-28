import 'dotenv/config';
import express from 'express';
import app from './app.js';
import { connect, disconnect } from './db.js';

const port = Number(process.env.PORT || 4000);
let server, vite;
async function stop() {
  server?.close();
  await vite?.close();
  await disconnect();
}

try {
  await connect();
  if (process.argv.includes('--production')) {
    app.use(express.static('client/dist'));
  } else {
    const { createServer } = await import('vite');
    vite = await createServer({
      root: 'client',
      server: { middlewareMode: true, fs: { allow: ['.', '../shared', '../node_modules'] } },
    });
    app.use(vite.middlewares);
  }
  server = app.listen(port, '127.0.0.1', (error) => {
    if (error) {
      console.error(error.message);
      process.exitCode = 1;
      void stop();
    } else {
      console.log('IssueFlow ready at http://127.0.0.1:' + port);
    }
  });
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch (error) {
  console.error(
    'Startup failed:',
    error.name,
    'Check MongoDB, .env and the README troubleshooting section.',
  );
  await stop();
  process.exitCode = 1;
}
