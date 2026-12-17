require('dotenv').config();
const express=require('express'); const cors=require('cors'); const morgan=require('morgan');
const app=express();
app.use(cors({ origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map(x=>x.trim()) : ['http://localhost:3000'], credentials:true }));
app.use(express.json({ limit:'2mb' })); app.use(express.urlencoded({ extended:true })); app.use(morgan('dev'));
// BetterAuth handler
app.use(async (req,res,next)=>{
  if(req.path.startsWith('/api/auth')){
    const { getAuth }=require('./config/auth'); const auth=getAuth();
    if(!auth) return res.status(503).json({ success:false, message:'Auth service not configured - set MONGODB_URI and BETTER_AUTH_SECRET in .env' });
    const { toNodeHandler }=require('better-auth/node');
    return toNodeHandler(auth)(req,res);
  }
  next();
});
app.use('/api', (req,res,next)=>{ if(req.path==='/health') return next(); const mongoose=require('mongoose'); if(mongoose.connection.readyState!==1) return res.status(503).json({success:false,message:'Database unavailable. Configure MONGODB_URI and verify network access.'}); next(); }, require('./routes'));
app.get('/',(req,res)=>res.json({ name:'CaterPro API', version:'1.0.0', docs:'See README', endpoints:['/api/packages','/api/categories','/api/bookings','/api/payments','/api/dashboard/*','/api/ai/chat'] }));
app.use((req,res)=>res.status(404).json({ success:false, message:'Route not found' }));
app.use((err,req,res,next)=>{ console.error(err); res.status(500).json({ success:false, message:err.message||'Server error' }); });
module.exports=app;
