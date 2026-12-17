const Package = require('../models/Package');
const Category = require('../models/Category');
// Challenge 1: backend search/filter/sort/pagination
exports.list = async (req,res)=>{
  try{
    const { search='', category='', minPrice, maxPrice, sort='newest', page=1, limit=12, featured } = req.query;
    const filter = { isActive:true };
    if(search) filter.name = { $regex: search, $options:'i' };
    if(category) filter.category = category;
    if(minPrice!==undefined && minPrice!=='') filter.pricePerPerson = { ...(filter.pricePerPerson||{}), $gte: Number(minPrice) };
    if(maxPrice!==undefined && maxPrice!=='') filter.pricePerPerson = { ...(filter.pricePerPerson||{}), $lte: Number(maxPrice) };
    if(featured==='true') filter.isFeatured = true;
    let sortObj = { createdAt:-1 };
    if(sort==='price-asc') sortObj = { pricePerPerson:1 };
    if(sort==='price-desc') sortObj = { pricePerPerson:-1 };
    if(sort==='name') sortObj = { name:1 };
    const p = Math.max(1, parseInt(page)), l = Math.min(50, parseInt(limit)||12);
    const total = await Package.countDocuments(filter);
    const data = await Package.find(filter).sort(sortObj).skip((p-1)*l).limit(l).lean();
    res.json({ success:true, data, total, page:p, pages: Math.ceil(total/l), limit:l });
  }catch(e){ res.status(500).json({ success:false, message:e.message }); }
};
exports.getOne = async (req,res)=>{
  const p = await Package.findById(req.params.id).lean();
  if(!p) return res.status(404).json({ success:false, message:'Package not found' });
  res.json({ success:true, data:p });
};
exports.create = async (req,res)=>{
  try{
    const body = req.body;
    if(!body.name || !body.description || !body.category || body.pricePerPerson==null || !body.minGuests) return res.status(400).json({ success:false, message:'Missing required fields' });
    const pkg = await Package.create({ ...body, managerId: req.user.id, managerName: req.user.name || req.user.businessName || '' });
    res.status(201).json({ success:true, data:pkg });
  }catch(e){ res.status(500).json({ success:false, message:e.message }); }
};
exports.myPackages = async (req,res)=>{
  const data = await Package.find({ managerId: req.user.id }).sort({ createdAt:-1 }).lean();
  res.json({ success:true, data, total:data.length });
};
exports.update = async (req,res)=>{
  const pkg = await Package.findById(req.params.id);
  if(!pkg) return res.status(404).json({ success:false, message:'Not found' });
  if(pkg.managerId !== req.user.id && req.user.role!=='admin') return res.status(403).json({ success:false, message:'Forbidden' });
  const allowed=['name','description','category','image','images','pricePerPerson','minGuests','menuItems','additionalInfo','isFeatured','isActive'];
  for(const key of allowed) if(req.body[key]!==undefined) pkg[key]=req.body[key];
  await pkg.save();
  res.json({ success:true, data:pkg });
};
exports.remove = async (req,res)=>{
  const pkg = await Package.findById(req.params.id);
  if(!pkg) return res.status(404).json({ success:false, message:'Not found' });
  if(pkg.managerId !== req.user.id && req.user.role!=='admin') return res.status(403).json({ success:false, message:'Forbidden' });
  // Protect historical bookings: soft delete if bookings exist
  const Booking = require('../models/Booking');
  const hasBookings = await Booking.exists({ packageId: pkg._id });
  if(hasBookings){ pkg.isActive=false; await pkg.save(); return res.json({ success:true, message:'Package archived (has historical bookings, kept for records)', data:pkg }); }
  await pkg.deleteOne(); res.json({ success:true, message:'Package deleted' });
};
exports.adminList = async (req,res)=>{
  const { search='', category='' } = req.query;
  const filter={}; if(search) filter.name={$regex:search,$options:'i'}; if(category) filter.category=category;
  const data = await Package.find(filter).sort({ createdAt:-1 }).lean();
  res.json({ success:true, data, total:data.length });
};
