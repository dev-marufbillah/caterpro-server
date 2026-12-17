require('dotenv').config();
const express=require('express'); const cors=require('cors'); const morgan=require('morgan'); const helmet=require('helmet'); const {rateLimit}=require('express-rate-limit');
const app=express();
if(process.env.NODE_ENV==='production') app.set('trust proxy',1);
app.disable('x-powered-by');
app.use(helmet({contentSecurityPolicy:false,crossOriginEmbedderPolicy:false}));
app.use(cors({ origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map(x=>x.trim()) : ['http://localhost:3000'], credentials:true }));
app.use(express.json({ limit:'1mb' })); app.use(express.urlencoded({ extended:true, limit:'1mb' }));
if(process.env.NODE_ENV!=='production') app.use(morgan('dev'));
else app.use((req,res,next)=>{const start=Date.now();res.on('finish',()=>console.log(JSON.stringify({method:req.method,path:req.path,status:res.statusCode,durationMs:Date.now()-start})));next()});
const authLimiter=rateLimit({windowMs:15*60*1000,limit:30,standardHeaders:'draft-8',legacyHeaders:false,message:{success:false,message:'Too many authentication requests. Please try again later.'}});
const aiLimiter=rateLimit({windowMs:60*1000,limit:12,standardHeaders:'draft-8',legacyHeaders:false,message:{success:false,message:'Assistant request limit reached. Please wait a moment.'}});
const paymentLimiter=rateLimit({windowMs:15*60*1000,limit:12,standardHeaders:'draft-8',legacyHeaders:false,message:{success:false,message:'Too many payment attempts. Please contact support if you need help.'}});
const gatewayCallbackLimiter=rateLimit({windowMs:60*1000,limit:300,standardHeaders:'draft-8',legacyHeaders:false,message:{success:false,message:'Payment callback rate limit exceeded.'}});
app.use('/api/auth',authLimiter);
app.use('/api/ai',aiLimiter);
app.use('/api/payments',(req,res,next)=>req.path.startsWith('/sslcommerz/')?gatewayCallbackLimiter(req,res,next):paymentLimiter(req,res,next));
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
app.use('/api', (req,res,next)=>{ if(req.path==='/health'||req.path==='/health/live') return next(); const mongoose=require('mongoose'); if(mongoose.connection.readyState!==1) return res.status(503).json({success:false,message:'Database unavailable. Configure MONGODB_URI and verify network access.'}); next(); }, require('./routes'));
app.get('/',(req,res)=>res.json({ name:'CaterPro API', version:'1.0.0', docs:'See README', endpoints:['/api/packages','/api/categories','/api/bookings','/api/payments','/api/dashboard/*','/api/ai/chat'] }));
app.use((req,res)=>res.status(404).json({ success:false, message:'Route not found' }));
app.use((err,req,res,next)=>{ if(process.env.NODE_ENV==='production') console.error(JSON.stringify({event:'request_error',method:req.method,path:req.path,status:err.status||500,code:err.code||'INTERNAL'})); else console.error(err); res.status(err.status||500).json({ success:false, message:process.env.NODE_ENV==='production'?'An unexpected server error occurred.':(err.message||'Server error') }); });
module.exports=app;
