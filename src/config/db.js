const mongoose = require('mongoose');
const { MongoClient } = require('mongodb');
let mongoClient, db;
async function connectDB(){
  const uri = process.env.MONGODB_URI;
  if(!uri){ console.warn('⚠️  MONGODB_URI not set - running without DB (set .env to enable)'); return null; }
  try{
    await mongoose.connect(uri, { dbName: process.env.DB_NAME || 'caterpro' });
    console.log('✅ MongoDB connected via Mongoose');
    mongoClient = new MongoClient(uri);
    await mongoClient.connect();
    db = mongoClient.db(process.env.DB_NAME || 'caterpro');
    console.log('✅ MongoDB native client ready for BetterAuth adapter');
    return { mongoose, mongoClient, db };
  }catch(e){ console.error('❌ MongoDB connection failed:', e.message); return null; }
}
function getDb(){ return db; }
function getMongoClient(){ return mongoClient; }
module.exports = { connectDB, getDb, getMongoClient };
