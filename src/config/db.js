const mongoose = require('mongoose');
const { MongoClient } = require('mongodb');
let mongoClient, db;
async function connectDB(){
  const uri = process.env.MONGODB_URI;
  if(!uri){ console.warn('⚠️  MONGODB_URI not set - running without DB (set .env to enable)'); return null; }
  try{
    await mongoose.connect(uri, { dbName: process.env.DB_NAME || 'caterpro', serverSelectionTimeoutMS: 10000 });
    console.log('✅ MongoDB connected via Mongoose');
    mongoClient = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
    await mongoClient.connect();
    db = mongoClient.db(process.env.DB_NAME || 'caterpro');
    await db.command({ping:1});
    console.log('✅ MongoDB native client ready for BetterAuth adapter');
    return { mongoose, mongoClient, db };
  }catch(e){ console.error('❌ MongoDB connection failed:', process.env.NODE_ENV==='production'?'Connection or authentication failed. Check Atlas network access and secret configuration.':e.message); if(mongoClient){await mongoClient.close().catch(()=>{});mongoClient=null;} if(mongoose.connection.readyState)await mongoose.disconnect().catch(()=>{}); db=null; return null; }
}
function getDb(){ return db; }
function getMongoClient(){ return mongoClient; }
module.exports = { connectDB, getDb, getMongoClient };
