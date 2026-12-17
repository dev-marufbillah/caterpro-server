const mongoose = require('mongoose');
const bookingSchema = new mongoose.Schema({
  customerId: { type: String, required: true, index: true },
  customerName: { type: String, default: '' },
  customerEmail: { type: String, default: '' },
  packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true },
  packageName: { type: String, default: '' },
  categorySnapshot: { type: String, default: '' },
  menuItemsSnapshot: [{ name:String, description:String, category:String, image:String }],
  managerId: { type: String, required: true, index: true },
  eventType: { type: String, required: true },
  eventDate: { type: Date, required: true },
  location: { type: String, required: true },
  guestCount: { type: Number, required: true, min: 1 },
  specialInstructions: { type: String, default: '' },
  pricePerPerson: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  bookingStatus: { type: String, enum: ['Pending','Confirmed','Rejected','Preparation','In Progress','Completed','Cancelled'], default: 'Pending', index: true },
  eventProgress: { type: String, enum: ['Confirmed','Preparation','In Progress','Completed'], default: 'Confirmed' },
  paymentStatus: { type: String, enum: ['Pending','Paid','Failed','Refunded','Awaiting Payment'], default: 'Pending', index: true },
  review: { rating: { type: Number }, comment: { type: String }, createdAt: { type: Date } },
}, { timestamps: true });
module.exports = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
