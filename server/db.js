import mongoose from 'mongoose';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

let localServer;
export async function connect() {
  let uri = process.env.MONGODB_URI;
  if (!uri) {
    const dbPath = path.resolve('.data', 'db');
    await mkdir(dbPath, { recursive: true });
    console.log('Starting local MongoDB. First run downloads the MongoDB binary…');
    const { MongoMemoryServer } = await import('mongodb-memory-server-core');
    localServer = await MongoMemoryServer.create({
      binary: { version: '7.0.24' },
      instance: {
        args: process.platform === 'win32' ? [] : ['--nounixsocket'],
        storageEngine: 'wiredTiger',
        dbPath,
        ip: '127.0.0.1',
      },
    });
    uri = localServer.getUri('issueflow');
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log('MongoDB connected');
}

export async function disconnect() {
  await mongoose.disconnect();
  if (localServer) await localServer.stop({ doCleanup: false });
}
