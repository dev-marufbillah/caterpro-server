const {publicError}=require('../utils/errors');
const Testimonial = require('../models/Testimonial');
const Wishlist = require('../models/Wishlist');
const Package = require('../models/Package');
exports.testimonials = async (req,res)=>{ const Booking=require('../models/Booking'); const seeded=await Testimonial.find({ isActive:true }).sort({ createdAt:-1 }).lean(); const reviews=await Booking.find({ bookingStatus:'Completed', 'review.rating':{ $gte:1 } }).sort({ 'review.createdAt':-1 }).limit(12).lean(); const live=reviews.map(b=>({_id:`review-${b._id}`,name:b.customerName||'CaterPro Customer',role:b.eventType||'Customer',rating:b.review.rating,comment:b.review.comment||'',createdAt:b.review.createdAt})); res.json({ success:true, data:[...live,...seeded].slice(0,12) }); };
exports.createTestimonial = async (req,res)=>{ const t = await Testimonial.create(req.body); res.status(201).json({ success:true, data:t }); };
exports.wishlistAdd = async (req,res)=>{ try{ const w = await Wishlist.create({ customerId:req.user.id, packageId:req.body.packageId }); res.status(201).json({ success:true, data:w }); }catch(e){ res.status(400).json({ success:false, message:'Already in wishlist' }); } };
exports.wishlistList = async (req,res)=>{ const ws = await Wishlist.find({ customerId:req.user.id }).populate('packageId').lean(); res.json({ success:true, data:ws }); };
exports.wishlistRemove = async (req,res)=>{ await Wishlist.findOneAndDelete({ customerId:req.user.id, packageId:req.params.packageId }); res.json({ success:true, message:'Removed' }); };
exports.aiChat = async (req,res)=>{
  try{ const { messages } = req.body; if(!Array.isArray(messages)||!messages.length) return res.status(400).json({ success:false, message:'Messages are required' }); if(messages.length>20||messages.some(m=>!['user','assistant'].includes(m?.role)||typeof m?.content!=='string'||m.content.length>2000)) return res.status(400).json({success:false,message:'Chat is limited to 20 messages of up to 2,000 characters each.'});
    const { chatWithAI } = require('../services/ai'); const result = await chatWithAI(messages); res.json({ success:true, data:result });
  }catch(e){ if(process.env.NODE_ENV!=='production')console.error('AI request failed:',e?.message); res.status(502).json({success:false,message:publicError(e,'CaterPro Assistant is temporarily unavailable. Please retry shortly.')}); }
};
exports.pdfQuotation = async (req,res)=>{
  const Booking = require('../models/Booking');
  const b = await Booking.findById(req.params.id).lean(); if(!b) return res.status(404).json({ success:false, message:'Not found' });
  if(b.customerId!==req.user.id && b.managerId!==req.user.id && req.user.role!=='admin') return res.status(403).json({ success:false, message:'Forbidden' });
  const PDFDocument = require('pdfkit'); const doc = new PDFDocument({ margin:50 });
  res.setHeader('Content-Type','application/pdf'); res.setHeader('Content-Disposition',`attachment; filename="CaterPro-Quotation-${b._id}.pdf"`);
  doc.pipe(res);
  doc.fontSize(24).fillColor('#142B25').text('CaterPro - Booking Summary', { align:'center' }); doc.moveDown();
  doc.fontSize(12).fillColor('#333').text(`Package: ${b.packageName}`).text(`Event: ${b.eventType} on ${new Date(b.eventDate).toDateString()}`).text(`Location: ${b.location}`).text(`Guests: ${b.guestCount}`).text(`Price per person: ${b.pricePerPerson} BDT`).text(`Total Amount: ${b.totalAmount} BDT`).text(`Booking Status: ${b.bookingStatus}`).text(`Payment Status: ${b.paymentStatus}`).moveDown().text('Payment is due in full after service completion (Pay After Service). Thank you for choosing CaterPro.');
  doc.end();
};
