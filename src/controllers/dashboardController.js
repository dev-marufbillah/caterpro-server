const Booking = require('../models/Booking');
const Package = require('../models/Package');
const Transaction = require('../models/Transaction');
// Challenge 3: MongoDB aggregation pipelines
exports.customer = async (req,res)=>{
  const id = req.user.id;
  const [stats] = await Booking.aggregate([
    { $match:{ customerId:id } },
    { $group:{ _id:null, total:{ $sum:1 }, pending:{ $sum:{ $cond:[{ $eq:['$bookingStatus','Pending'] },1,0] } }, confirmed:{ $sum:{ $cond:[{ $eq:['$bookingStatus','Confirmed'] },1,0] } }, completed:{ $sum:{ $cond:[{ $eq:['$bookingStatus','Completed'] },1,0] } } } }
  ]);
  const [paid] = await Transaction.aggregate([{ $match:{ customerId:id, status:'Paid' } }, { $group:{ _id:null, total:{ $sum:'$amount' }, count:{ $sum:1 } } }]);
  const recent = await Booking.find({ customerId:id }).sort({ createdAt:-1 }).limit(5).lean();
  const statusDist = await Booking.aggregate([{ $match:{ customerId:id } }, { $group:{ _id:'$bookingStatus', count:{ $sum:1 } } }]);
  res.json({ success:true, data:{ stats: stats||{ total:0,pending:0,confirmed:0,completed:0 }, paid: paid||{ total:0,count:0 }, recent, statusDist } });
};
exports.manager = async (req,res)=>{
  const id = req.user.id;
  const [stats] = await Booking.aggregate([
    { $match:{ managerId:id } },
    { $group:{ _id:null, totalBookings:{ $sum:1 }, requests:{ $sum:{ $cond:[{ $eq:['$bookingStatus','Pending'] },1,0] } }, confirmed:{ $sum:{ $cond:[{ $eq:['$bookingStatus','Confirmed'] },1,0] } }, completed:{ $sum:{ $cond:[{ $eq:['$bookingStatus','Completed'] },1,0] } }, awaiting:{ $sum:{ $cond:[{ $eq:['$paymentStatus','Awaiting Payment'] },1,0] } } } }
  ]);
  const pkgCount = await Package.countDocuments({ managerId:id });
  const [revenue] = await Transaction.aggregate([{ $match:{ managerId:id, status:'Paid' } }, { $group:{ _id:null, total:{ $sum:'$amount' }, count:{ $sum:1 } } }]);
  const monthlyRevenue = await Transaction.aggregate([
    { $match:{ managerId:id, status:'Paid' } },
    { $group:{ _id:{ $month:'$createdAt' }, revenue:{ $sum:'$amount' }, count:{ $sum:1 } } }, { $sort:{ '_id':1 } }
  ]);
  const statusDist = await Booking.aggregate([{ $match:{ managerId:id } }, { $group:{ _id:'$bookingStatus', count:{ $sum:1 } } }]);
  const popular = await Booking.aggregate([{ $match:{ managerId:id } }, { $group:{ _id:'$packageName', count:{ $sum:1 } } }, { $sort:{ count:-1 } }, { $limit:5 }]);
  const awaitingList = await Booking.find({ managerId:id, paymentStatus:'Awaiting Payment' }).lean();
  const recent = await Booking.find({ managerId:id }).sort({ createdAt:-1 }).limit(5).lean();
  res.json({ success:true, data:{ stats: stats||{}, pkgCount, revenue: revenue||{ total:0,count:0 }, monthlyRevenue, statusDist, popular, awaitingList, recent } });
};
exports.admin = async (req,res)=>{
  const { getDb } = require('../config/db'); const db = getDb();
  let totalCustomers=0,totalManagers=0;
  if(db){ totalCustomers = await db.collection('user').countDocuments({ role:'customer' }); totalManagers = await db.collection('user').countDocuments({ role:'manager' }); }
  const totalPackages = await Package.countDocuments({});
  const totalBookings = await Booking.countDocuments({});
  const completed = await Booking.countDocuments({ bookingStatus:'Completed' });
  const [revenue] = await Transaction.aggregate([{ $match:{ status:'Paid' } }, { $group:{ _id:null, total:{ $sum:'$amount' }, count:{ $sum:1 } } }]);
  const monthlyRevenue = await Transaction.aggregate([{ $match:{ status:'Paid' } }, { $group:{ _id:{ year:{ $year:'$createdAt' }, month:{ $month:'$createdAt' } }, revenue:{ $sum:'$amount' } } }, { $sort:{ '_id.year':1, '_id.month':1 } }]);
  const statusDist = await Booking.aggregate([{ $group:{ _id:'$bookingStatus', count:{ $sum:1 } } }]);
  const popular = await Booking.aggregate([{ $group:{ _id:'$packageName', count:{ $sum:1 } } }, { $sort:{ count:-1 } }, { $limit:5 }]);
  const awaiting = await Booking.countDocuments({ paymentStatus:'Awaiting Payment' });
  const recent=await Booking.find().sort({createdAt:-1}).limit(5).lean();
  res.json({ success:true, data:{ totalCustomers, totalManagers, totalPackages, totalBookings, completed, revenue: revenue||{ total:0,count:0 }, monthlyRevenue, statusDist, popular, awaiting, recent } });
};
