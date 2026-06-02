require('dotenv').config();

const { MongoClient } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shop_api';
const USE_IN_MEMORY_DB = String(process.env.USE_IN_MEMORY_DB || '').toLowerCase() === 'true';

let client = null;
let db = null;
let mongoMemoryServer = null;

async function connect() {
  if (db) return db;

  let uri = MONGODB_URI;

  if (USE_IN_MEMORY_DB) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongoMemoryServer = await MongoMemoryServer.create();
    uri = mongoMemoryServer.getUri();
  }

  client = new MongoClient(uri);
  await client.connect();
  db = client.db();

  await db.collection('users').createIndex({ email: 1 }, { unique: true });

  return db;
}

function getDb() {
  if (!db) throw new Error('Database not connected. Call connect() first.');
  return db;
}

async function close() {
  if (client) {
    await client.close();
  }
  client = null;
  db = null;

  if (mongoMemoryServer) {
    await mongoMemoryServer.stop();
  }
  mongoMemoryServer = null;
}

module.exports = { connect, getDb, close };

