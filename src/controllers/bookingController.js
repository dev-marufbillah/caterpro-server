const {publicError}=require('../utils/errors');
const Booking = require('../models/Booking');
const Package = require('../models/Package');
const { sendEmail } = require('../services/email');
const { calculateBookingTotal, canTransition } = require('../utils/booking');
const {escapeRegex}=require('../utils/search');
exports.create = async (req,res)=>{
  try{
    const { packageId, eventType, eventDate, location, guestCount, specialInstructions='' } = req.body;
    if(!packageId || !eventType || !eventDate || !location || !guestCount) return res.status(400).json({ success:false, message:'Missing required fields' });
    const pkg = await Package.findById(packageId);
    if(!pkg || !pkg.isActive) return res.status(404).json({ success:false, message:'Package not found' });
    const guests = parseInt(guestCount);
    if(guests < pkg.minGuests) return res.status(400).json({ success:false, message:`Minimum ${pkg.minGuests} guests required for this package` });
    const date = new Date(eventDate);
    if(isNaN(date) || date < new Date(new Date().setHours(0,0,0,0))) return res.status(400).json({ success:false, message:'Event date must be in the future' });
    // Backend calculates total - NEVER trust frontend amount
    const totalAmount = calculateBookingTotal(pkg.pricePerPerson, guests);
    const booking = await Booking.create({
      customerId: req.user.id, customerName: req.user.name||'', customerEmail: req.user.email||'',
      packageId: pkg._id, packageName: pkg.name, categorySnapshot:pkg.category, menuItemsSnapshot:(pkg.menuItems||[]).map(m=>({name:m.name,description:m.description,category:m.category,image:m.image})), managerId: pkg.managerId,
      eventType, eventDate: date, location, guestCount: guests, specialInstructions,
      pricePerPerson: pkg.pricePerPerson, totalAmount, bookingStatus:'Pending', paymentStatus:'Pending'
    });
    sendEmail(req.user.email, 'Booking request submitted - CaterPro', `<p>Your booking for <b>${pkg.name}</b> on ${date.toDateString()} for ${guests} guests has been submitted. Total: ${totalAmount} BDT (pay after service).</p>`);
    res.status(201).json({ success:true, data:booking });
  }catch(e){ res.status(500).json({ success:false, message:publicError(e) }); }
};
exports.myBookings = async (req,res)=>{
  const data = await Booking.find({ customerId: req.user.id }).sort({ createdAt:-1 }).lean();
  res.json({ success:true, data, total:data.length });
};
exports.managerBookings = async (req,res)=>{
  const { status='' } = req.query;
  const filter={ managerId: req.user.id }; if(status) filter.bookingStatus=status;
  const data = await Booking.find(filter).sort({ createdAt:-1 }).lean();
  res.json({ success:true, data, total:data.length });
};
exports.managerEvents = async (req,res)=>{
  const data = await Booking.find({ managerId: req.user.id, bookingStatus:{ $in:['Confirmed','Preparation','In Progress','Completed'] } }).sort({ eventDate:1 }).lean();
  res.json({ success:true, data, total:data.length });
};
exports.adminBookings = async (req,res)=>{
  const { search='', status='', paymentStatus='', managerId='', date='' } = req.query;
  const filter={};
  if(search){if(String(search).length>100)return res.status(400).json({success:false,message:'Search must be 100 characters or fewer'});const safe=escapeRegex(search);filter.$or=[{customerName:{$regex:safe,$options:'i'}},{customerEmail:{$regex:safe,$options:'i'}},{packageName:{$regex:safe,$options:'i'}}];}
  if(status) filter.bookingStatus=status;
  if(paymentStatus) filter.paymentStatus=paymentStatus;
  if(managerId) filter.managerId=managerId;
  if(date) filter.eventDate={ $gte:new Date(date) };
  const data = await Booking.find(filter).sort({ createdAt:-1 }).lean();
  res.json({ success:true, data, total:data.length });
};
exports.getOne = async (req,res)=>{
  const b = await Booking.findById(req.params.id).lean();
  if(!b) return res.status(404).json({ success:false, message:'Booking not found' });
  if(b.customerId!==req.user.id && b.managerId!==req.user.id && req.user.role!=='admin') return res.status(403).json({ success:false, message:'Forbidden' });
  const pkg = await Package.findById(b.packageId).lean();
  res.json({ success:true, data:{ ...b, package: pkg ? { ...pkg, menuItems:b.menuItemsSnapshot?.length ? b.menuItemsSnapshot : pkg.menuItems } : { menuItems:b.menuItemsSnapshot||[] } } });
};
exports.cancel = async (req,res)=>{
  const b = await Booking.findById(req.params.id);
  if(!b) return res.status(404).json({ success:false, message:'Not found' });
  if(b.customerId!==req.user.id) return res.status(403).json({ success:false, message:'Forbidden' });
  if(b.bookingStatus!=='Pending') return res.status(400).json({ success:false, message:'Only pending requests can be cancelled' });
  b.bookingStatus='Cancelled'; await b.save(); res.json({ success:true, data:b });
};
exports.updateStatus = async (req,res)=>{
  // Manager: accept/reject + event progress. Never allow manual Paid.
  const { bookingStatus, eventProgress } = req.body;
  const b = await Booking.findById(req.params.id);
  if(!b) return res.status(404).json({ success:false, message:'Not found' });
  if(b.managerId!==req.user.id && req.user.role!=='admin') return res.status(403).json({ success:false, message:'Forbidden' });
  if(bookingStatus){
    const allowed=['Confirmed','Rejected','Preparation','In Progress','Completed'];
    if(!allowed.includes(bookingStatus)) return res.status(400).json({ success:false, message:'Invalid status' });
    if(!canTransition(b.bookingStatus,bookingStatus)) return res.status(400).json({ success:false, message:`Invalid booking transition from ${b.bookingStatus} to ${bookingStatus}` });
    b.bookingStatus=bookingStatus;
    if(['Confirmed','Preparation','In Progress','Completed'].includes(bookingStatus)) b.eventProgress = bookingStatus==='Confirmed'?'Confirmed':bookingStatus;
    if(bookingStatus==='Completed' && b.paymentStatus==='Pending') b.paymentStatus='Awaiting Payment';
  }
  if(eventProgress) b.eventProgress=eventProgress;
  await b.save();
  sendEmail(b.customerEmail, `Booking ${bookingStatus} - CaterPro`, `<p>Your booking for ${b.packageName} is now <b>${bookingStatus}</b>.</p>`);
  res.json({ success:true, data:b });
};
exports.review = async (req,res)=>{
  const { rating, comment } = req.body;
  const b = await Booking.findById(req.params.id);
  if(!b || b.customerId!==req.user.id) return res.status(403).json({ success:false, message:'Forbidden' });
  if(b.bookingStatus!=='Completed') return res.status(400).json({ success:false, message:'Only completed bookings can be reviewed' });
  b.review={ rating: Math.min(5,Math.max(1,rating)), comment, createdAt:new Date() }; await b.save();
  res.json({ success:true, data:b });
};
