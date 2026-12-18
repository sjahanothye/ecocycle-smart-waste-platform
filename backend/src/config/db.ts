import mongoose from 'mongoose';
import { MongoClient } from 'mongodb';
import { env } from './env.js';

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
