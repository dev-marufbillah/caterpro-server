require('dotenv').config();
const app=require('./app');
const { connectDB }=require('./config/db');
const { initAuth }=require('./config/auth');
const PORT=process.env.PORT||5000;
(async()=>{
  if(process.env.NODE_ENV==='production'){
    for(const key of ['MONGODB_URI','BETTER_AUTH_SECRET','BETTER_AUTH_URL','CLIENT_URL','SERVER_URL']) if(!process.env[key]) throw new Error(`${key} is required in production`);
    if(process.env.BETTER_AUTH_SECRET.length<32) throw new Error('BETTER_AUTH_SECRET must be at least 32 characters');
    if(!process.env.SERVER_URL.startsWith('https://')||!process.env.BETTER_AUTH_URL.startsWith('https://')||!process.env.CLIENT_URL.split(',').every(x=>x.trim().startsWith('https://'))) throw new Error('Production URLs must use HTTPS');
  }
  const connected=await connectDB();
  if(process.env.NODE_ENV==='production'&&!connected) throw new Error('MongoDB connection failed; refusing to start production API');
  await initAuth();
  if(process.env.NODE_ENV==='production'){
    if(!require('./config/auth').getAuth()) throw new Error('BetterAuth failed to initialize; refusing to start production API');
    for(const model of [require('./models/Category'),require('./models/Package'),require('./models/Booking'),require('./models/Transaction'),require('./models/Wishlist')]) await model.createIndexes();
  }
  app.listen(PORT, '0.0.0.0', ()=> console.log(`CaterPro API listening on port ${PORT}`));
})();
