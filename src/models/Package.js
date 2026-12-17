const mongoose = require('mongoose');
const menuItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  category: { type: String, enum: ['Appetizer','Main Course','Dessert','Beverage','Side','Salad','Other'], default: 'Main Course' },
  image: { type: String, default: '' },
}, { _id: true });
const packageSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  image: { type: String, default: '' },
  images: [{ type: String }],
  pricePerPerson: { type: Number, required: true, min: 0 },
  minGuests: { type: Number, required: true, min: 1 },
  menuItems: [menuItemSchema],
  additionalInfo: { type: String, default: '' },
  managerId: { type: String, required: true, index: true },
  managerName: { type: String, default: '' },
  isFeatured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  rating: { type: Number, default: 4.5 },
  reviewsCount: { type: Number, default: 0 },
}, { timestamps: true });
packageSchema.index({ name: 'text', description: 'text' });
module.exports = mongoose.models.Package || mongoose.model('Package', packageSchema);
