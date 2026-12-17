const {publicError}=require('../utils/errors');
const Booking = require('../models/Booking');
const Transaction = require('../models/Transaction');
const { genTxId, initiateStripePayment, initiateSSLCommerz, verifyStripeSession, verifySSLCommerz } = require('../services/payment');
const { sendEmail } = require('../services/email');

async function confirmSSLCommerzCallback(payload){
  const transactionId=payload.tran_id||payload.value_b;
  const tx=await Transaction.findOne({transactionId});
  if(!tx) return {ok:false,reason:'Transaction not found'};
  if(tx.status==='Paid') return {ok:true,tx,alreadyPaid:true};
  const amount=Number(payload.amount);
  if(!payload.val_id||!Number.isFinite(amount)||amount!==Number(tx.amount)||String(payload.currency||'').toUpperCase()!=='BDT') return {ok:false,reason:'Callback amount/currency/validation reference mismatch'};
  const verified=await verifySSLCommerz(payload.val_id,transactionId,tx.amount,'BDT');
  if(!verified) return {ok:false,reason:'SSLCommerz validation API did not verify the transaction'};
  tx.status='Paid';tx.gatewayResponse={verified:true,provider:'SSLCommerz',at:new Date()};await tx.save();
  const booking=await Booking.findById(tx.bookingId);
  if(!booking||booking.bookingStatus!=='Completed'||Number(booking.totalAmount)!==Number(tx.amount)){
    // A gateway success that no longer matches an eligible booking is never reflected as paid.
    tx.status='Pending';tx.gatewayResponse={verified:false,provider:'SSLCommerz',reason:'Booking eligibility/amount mismatch',at:new Date()};await tx.save();
    return {ok:false,reason:'Booking is not eligible for payment'};
  }
  booking.paymentStatus='Paid';await booking.save();
  sendEmail(booking.customerEmail,'Payment successful - CaterPro',`<p>Payment of ${tx.amount} BDT received for ${booking.packageName}. Transaction ${tx.transactionId}</p>`);
  return {ok:true,tx,booking};
}
exports.sslcommerzIPN=async(req,res)=>{
  try{const result=await confirmSSLCommerzCallback(req.body||{});if(!result.ok)return res.status(400).json({success:false,message:result.reason});return res.status(200).json({success:true,message:result.alreadyPaid?'Already verified':'SSLCommerz payment verified'});}
  catch(e){return res.status(500).json({success:false,message:'IPN verification failed'});}
};
exports.sslcommerzSuccess=async(req,res)=>{
  const client=(process.env.CLIENT_URL||'').split(',')[0].trim().replace(/\/$/,'');
  const payload={...(req.query||{}),...(req.body||{})};
  const result=await confirmSSLCommerzCallback(payload).catch(()=>({ok:false}));
  const tx=payload.tran_id||payload.value_b||'';
  return res.redirect(303,`${client}${result.ok?'/payment/success':'/payment/cancel'}?tx=${encodeURIComponent(tx)}`);
};
async function recordUnpaidAttempt(txId,reason){if(!txId)return;await Transaction.updateOne({transactionId:String(txId),status:'Pending'},{$set:{status:'Failed',gatewayResponse:{provider:'SSLCommerz',reason,verified:false,at:new Date()}}});}
exports.sslcommerzFail=async(req,res)=>{const client=(process.env.CLIENT_URL||'').split(',')[0].trim().replace(/\/$/,'');const tx=req.body?.tran_id||req.query?.tran_id||'';await recordUnpaidAttempt(tx,'Gateway returned failure');return res.redirect(303,`${client}/payment/cancel?tx=${encodeURIComponent(tx)}&result=failed`)};
exports.sslcommerzCancel=async(req,res)=>{const client=(process.env.CLIENT_URL||'').split(',')[0].trim().replace(/\/$/,'');const tx=req.body?.tran_id||req.query?.tran_id||'';await recordUnpaidAttempt(tx,'Customer cancelled checkout');return res.redirect(303,`${client}/payment/cancel?tx=${encodeURIComponent(tx)}&result=cancelled`)};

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
    if(!tx){ try{tx=await Transaction.create({ transactionId: genTxId(), bookingId: booking._id, customerId: req.user.id, customerName: req.user.name, managerId: booking.managerId, amount: booking.totalAmount, status:'Pending', method: req.body.method==='Stripe'?'Stripe':'SSLCommerz' });}catch(err){if(err.code!==11000)throw err;tx=await Transaction.findOne({bookingId:booking._id,status:'Pending'});if(!tx)throw err;} }
    const result = tx.method==='SSLCommerz' ? await initiateSSLCommerz(booking, tx) : await initiateStripePayment(booking, tx);
    res.json({ success:true, data: result, transaction: tx });
  }catch(e){ res.status(500).json({ success:false, message:publicError(e) }); }
};
exports.verify = async (req,res)=>{
  // Server-side verification only - frontend response alone never marks Paid
  const { sessionId, val_id, amount, currency } = req.body;
  const transactionId = req.body.transactionId || req.body.tran_id;
  const tx = await Transaction.findOne({ transactionId });
  if(!tx) return res.status(404).json({ success:false, message:'Transaction not found' });
  if(tx.status==='Paid') return res.json({success:true,message:'Payment already verified',data:tx});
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
  // An untrusted callback must never mutate transaction state. Gateway failure/IPN handling can persist a failure only after authenticating the gateway response.
  res.status(400).json({ success:false, message:'Payment verification failed; no payment status was changed' });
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
