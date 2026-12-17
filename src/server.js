require('dotenv').config();
const app=require('./app');
const { connectDB }=require('./config/db');
const { initAuth }=require('./config/auth');
const PORT=process.env.PORT||5000;
(async()=>{
  if(process.env.NODE_ENV==='production'&&!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required in production');
  const connected=await connectDB();
  if(process.env.NODE_ENV==='production'&&!connected) throw new Error('MongoDB connection failed; refusing to start production API');
  await initAuth();
  if(process.env.NODE_ENV==='production'){
    if(!require('./config/auth').getAuth()) throw new Error('BetterAuth failed to initialize; refusing to start production API');
    const Transaction=require('./models/Transaction'); await Transaction.createIndexes();
  }
  app.listen(PORT, '0.0.0.0', ()=> console.log(`🚀 CaterPro server running on http://localhost:${PORT}`));
})();
