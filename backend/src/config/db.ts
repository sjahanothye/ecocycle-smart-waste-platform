import dns from 'node:dns';
import mongoose from 'mongoose';
import { MongoClient } from 'mongodb';
import { env } from './env.js';

// Work around Windows local DNS resolvers rejecting MongoDB Atlas SRV lookups
if (process.platform === 'win32' && env.mongodbUri.startsWith('mongodb+srv://')) {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

let mongoClient: MongoClient | null = null;
let mongoClientPromise: Promise<MongoClient> | null = null;

export async function connectDB(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;

  await mongoose.connect(env.mongodbUri);
  console.log('MongoDB connected via Mongoose');
}

export function getMongoClient(): MongoClient {
  if (!mongoClient) {
    mongoClient = new MongoClient(env.mongodbUri);
  }
  return mongoClient;
}

export async function getConnectedDb() {
  const client = getMongoClient();
  if (!mongoClientPromise) {
    mongoClientPromise = client.connect();
  }
  await mongoClientPromise;
  return client.db();
}
