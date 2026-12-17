const Booking = require('../models/Booking');
const Transaction = require('../models/Transaction');
const { genTxId, initiateStripePayment, initiateSSLCommerz, verifyStripeSession, verifySSLCommerz } = require('../services/payment');
const { sendEmail } = require('../services/email');
exports.initiate = async (req,res)=>{
  try{
    const booking = await Booking.findById(req.params.bookingId);
    if(!booking) return res.status(404).json({ success:false, message:'Booking not found' });
    if(booking.customerId!==req.user.id) return res.status(403).json({ success:false, message:'Forbidden' });
    if(booking.bookingStatus!=='Completed') return res.status(400).json({ success:false, message:'Payment is only available after event completion' });
    if(booking.paymentStatus==='Paid') return res.status(400).json({ success:false, message:'Already paid - duplicate payment prevented' });
    // Prevent duplicate pending successful
    const existing = await Transaction.findOne({ bookingId: booking._id, status:'Paid' });
    if(existing) return res.status(400).json({ success:false, message:'Duplicate payment prevented' });
    let tx = await Transaction.findOne({ bookingId: booking._id, status:'Pending' });
    if(!tx) tx = await Transaction.create({ transactionId: genTxId(), bookingId: booking._id, customerId: req.user.id, customerName: req.user.name, managerId: booking.managerId, amount: booking.totalAmount, status:'Pending', method: req.body.method==='SSLCommerz'?'SSLCommerz':'Stripe' });
    const result = tx.method==='SSLCommerz' ? await initiateSSLCommerz(booking, tx) : await initiateStripePayment(booking, tx);
    res.json({ success:true, data: result, transaction: tx });
  }catch(e){ res.status(500).json({ success:false, message:e.message }); }
};
exports.verify = async (req,res)=>{
  // Server-side verification only - frontend response alone never marks Paid
  const { sessionId, val_id, amount, currency } = req.body;
  const transactionId = req.body.transactionId || req.body.tran_id;
  const tx = await Transaction.findOne({ transactionId });
  if(!tx) return res.status(404).json({ success:false, message:'Transaction not found' });
  let verified=false;
  if(sessionId && process.env.STRIPE_SECRET_KEY && sessionId===tx.gatewaySessionId) verified = await verifyStripeSession(sessionId, tx);
  else if(val_id && process.env.SSLCOMMERZ_STORE_ID && amount!==undefined && Number(amount)===Number(tx.amount) && currency==='BDT') verified = await verifySSLCommerz(val_id, transactionId, tx.amount, 'BDT');
  else if(process.env.NODE_ENV!=='production' && req.body.demoConfirm===true && !process.env.STRIPE_SECRET_KEY && !process.env.SSLCOMMERZ_STORE_ID){
    // Dev-only demo confirm when no gateway configured - clearly labelled, disabled in production
    verified=true;
  }
  if(verified){
    tx.status='Paid'; tx.gatewayResponse={ verified:true, at:new Date() }; await tx.save();
    const booking = await Booking.findById(tx.bookingId); if(booking){ booking.paymentStatus='Paid'; await booking.save(); sendEmail(booking.customerEmail,'Payment successful - CaterPro',`<p>Payment of ${tx.amount} BDT received for ${booking.packageName}. Transaction ${tx.transactionId}</p>`); }
    return res.json({ success:true, message:'Payment verified and marked Paid', data:tx });
  }
  tx.status='Failed'; await tx.save();
  res.status(400).json({ success:false, message:'Payment verification failed' });
};
exports.myPayments = async (req,res)=>{ const data = await Transaction.find({ customerId:req.user.id }).sort({ createdAt:-1 }).lean(); res.json({ success:true, data }); };
exports.managerPayments = async (req,res)=>{ const data = await Transaction.find({ managerId:req.user.id }).sort({ createdAt:-1 }).lean(); res.json({ success:true, data }); };
exports.adminTransactions = async (req,res)=>{
  const { status='' } = req.query; const filter={}; if(status) filter.status=status;
  const data = await Transaction.find(filter).sort({ createdAt:-1 }).lean(); res.json({ success:true, data, total:data.length });
};
exports.getOne = async (req,res)=>{
  const tx = await Transaction.findById(req.params.id).lean(); if(!tx) return res.status(404).json({ success:false, message:'Not found' });
  if(tx.customerId!==req.user.id && tx.managerId!==req.user.id && req.user.role!=='admin') return res.status(403).json({ success:false, message:'Forbidden' });
  res.json({ success:true, data:tx });
};
