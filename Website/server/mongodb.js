import { MongoClient } from "mongodb";
import process from "node:process";

let client;

export async function connectToMongoDB() {
  if (client) return client;
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Set MONGODB_URI to connect to MongoDB.");
  }

  const connection = new MongoClient(uri);
  await connection.connect();
  client = connection;
  console.log("Successfully connected to MongoDB.");
  return client;
}

export async function disconnectFromMongoDB() {
  if (!client) return;
  const connection = client;
  client = undefined;
  await connection.close();
}
