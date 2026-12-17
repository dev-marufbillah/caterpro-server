const {publicError}=require('../utils/errors');
const { getDb } = require('../config/db');
const {escapeRegex}=require('../utils/search');
exports.listUsers = async (req,res)=>{
  const { role='', search='' } = req.query; const db=getDb(); if(!db) return res.json({ success:true, data:[], total:0 });
  const filter={}; if(role) filter.role=role; if(search){if(String(search).length>100)return res.status(400).json({success:false,message:'Search must be 100 characters or fewer'});const safe=escapeRegex(search);filter.$or=[{ name:{$regex:safe,$options:'i'} },{ email:{$regex:safe,$options:'i'} }];}
  const data = await db.collection('user').find(filter).project({ password:0 }).sort({ createdAt:-1 }).toArray();
  res.json({ success:true, data, total:data.length });
};
exports.createManager = async (req,res)=>{
  // Admin-authorized manager creation - users cannot self-assign manager/admin
  const { name, email, password, businessName, phone } = req.body;
  if(!name||!email||!password) return res.status(400).json({ success:false, message:'Name, email, password required' });
  const { getAuth } = require('../config/auth'); const auth=getAuth(); const db=getDb();
  if(!auth||!db) return res.status(500).json({ success:false, message:'Auth not configured' });
  try{
    const result = await auth.api.signUpEmail({ body:{ name, email, password }, headers: new Headers() });
    const userId = result.user?.id || result.id;
    await db.collection('user').updateOne({ _id: userId }, { $set:{ role:'manager', businessName: businessName||'', phone: phone||'', isActive:true } });
    res.status(201).json({ success:true, message:'Catering Manager created', data:{ id:userId, name, email, role:'manager' } });
  }catch(e){ res.status(400).json({ success:false, message:publicError(e) }); }
};
exports.updateUser = async (req,res)=>{
  const db=getDb(); if(!db) return res.status(500).json({ success:false, message:'DB not connected' });
  const { role, isActive } = req.body; const update={};
  if(role && ['customer','manager','admin'].includes(role)) update.role=role;
  if(typeof isActive==='boolean') update.isActive=isActive;
  const r = await db.collection('user').updateOne({ _id:req.params.id }, { $set:update });
  if(!r.matchedCount) return res.status(404).json({ success:false, message:'User not found' });
  res.json({ success:true, message:'User updated' });
};
exports.getUser = async (req,res)=>{
  const db=getDb(); if(!db) return res.status(500).json({ success:false, message:'DB not connected' });
  const u = await db.collection('user').findOne({ _id:req.params.id }, { projection:{ password:0 } });
  if(!u) return res.status(404).json({ success:false, message:'Not found' });
  const Package=require('../models/Package'); const Booking=require('../models/Booking');
  const packages = await Package.find({ managerId:req.params.id }).lean();
  const bookings = await Booking.find({ $or:[{ customerId:req.params.id },{ managerId:req.params.id }] }).lean();
  res.json({ success:true, data:{ ...u, packages, bookings } });
};
exports.updateProfile = async (req,res)=>{
  const db=getDb(); if(!db) return res.status(500).json({ success:false, message:'DB not connected' });
  const allowed=['name','image','phone','businessName','businessDescription','address'];
  const update={}; allowed.forEach(k=>{ if(req.body[k]!==undefined) update[k]=req.body[k]; });
  await db.collection('user').updateOne({ _id:req.user.id }, { $set:update });
  const u = await db.collection('user').findOne({ _id:req.user.id }, { projection:{ password:0 } });
  res.json({ success:true, data:u });
};
exports.me = async (req,res)=>{ res.json({ success:true, data:req.user }); };
