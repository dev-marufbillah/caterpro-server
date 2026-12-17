const {publicError}=require('../utils/errors');
const Category = require('../models/Category');
exports.list = async (req,res)=>{ const data = await Category.find({ isActive:true }).sort({ name:1 }).lean(); res.json({ success:true, data }); };
exports.adminList = async (req,res)=>{ const data = await Category.find().sort({ name:1 }).lean(); res.json({ success:true, data }); };
exports.create = async (req,res)=>{ try{ const c = await Category.create(req.body); res.status(201).json({ success:true, data:c }); }catch(e){ res.status(400).json({ success:false, message:publicError(e) }); } };
exports.update = async (req,res)=>{ const c = await Category.findByIdAndUpdate(req.params.id, req.body, { new:true }); if(!c) return res.status(404).json({ success:false, message:'Not found' }); res.json({ success:true, data:c }); };
exports.remove = async (req,res)=>{ const c = await Category.findById(req.params.id); if(!c) return res.status(404).json({ success:false, message:'Not found' }); c.isActive=false; await c.save(); res.json({ success:true, message:'Category deactivated' }); };
