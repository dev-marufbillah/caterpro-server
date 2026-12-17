const mongoose = require('mongoose');
const txSchema = new mongoose.Schema({
  transactionId: { type: String, unique: true, required: true, index: true },
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
  customerId: { type: String, required: true },
  customerName: { type: String, default: '' },
  managerId: { type: String, default: '' },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'BDT' },
  method: { type: String, enum: ['Stripe','SSLCommerz','Card','bKash','Nagad','Bank'], default: 'Stripe' },
  status: { type: String, enum: ['Pending','Paid','Failed','Refunded'], default: 'Pending', index: true },
  gatewayResponse: { type: mongoose.Schema.Types.Mixed, default: {} },
  gatewaySessionId: { type: String, default: '' },
}, { timestamps: true });
txSchema.index({ bookingId:1 }, { unique:true, partialFilterExpression:{ status:'Paid' } });
txSchema.index({ bookingId:1 }, { unique:true, partialFilterExpression:{ status:'Pending' } });
module.exports = mongoose.models.Transaction || mongoose.model('Transaction', txSchema);
