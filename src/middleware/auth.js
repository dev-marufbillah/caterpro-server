// BetterAuth session + its signed JWT plugin are the only auth sources.
async function userFromSession(req){
  const { getAuth } = require('../config/auth');
  const auth = getAuth();
  if(!auth) return null;
  try{
    const { fromNodeHeaders } = require('better-auth/node');
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if(session?.user) return session.user;
  }catch(e){}
  const header=req.headers.authorization||'';
  if(header.startsWith('Bearer ')){
    try{
      const result=await auth.api.verifyJWT({ body:{ token:header.slice(7) } });
      const payload=result?.payload||result;
      const id=payload?.sub||payload?.id;
      if(!id) return null;
      const { getDb }=require('../config/db'); const db=getDb();
      const user=db?await db.collection('user').findOne({ _id:String(id) }):null;
      if(!user) return null;
      return { id:String(user._id), name:user.name, email:user.email, role:user.role||'customer', isActive:user.isActive!==false, image:user.image };
    }catch(e){ return null; }
  }
  return null;
}
async function requireAuth(req,res,next){
  try{
    const user=await userFromSession(req);
    if(!user) return res.status(401).json({success:false,message:'Unauthorized - please login'});
    if(user.isActive===false) return res.status(403).json({success:false,message:'Account deactivated'});
    // Refresh role/account flags from MongoDB to prevent stale-session privilege use.
    const {getDb}=require('../config/db');const db=getDb();
    if(db){const fresh=await db.collection('user').findOne({_id:String(user.id||user._id)});if(!fresh)return res.status(401).json({success:false,message:'Account no longer exists'});if(fresh.isActive===false)return res.status(403).json({success:false,message:'Account deactivated'});user.role=fresh.role||'customer';user.name=fresh.name||user.name;user.email=fresh.email||user.email;user.isActive=fresh.isActive!==false;user.id=String(fresh._id);}
    req.user=user;next();
  }catch(e){next(e)}
}
function requireRole(...roles){return(req,res,next)=>{if(!req.user)return res.status(401).json({success:false,message:'Unauthorized'});if(!roles.includes(req.user.role))return res.status(403).json({success:false,message:'Forbidden - insufficient permissions'});next()}}
module.exports={requireAuth,requireRole,getSessionUser:userFromSession};
