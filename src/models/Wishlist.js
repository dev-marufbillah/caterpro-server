const mongoose = require('mongoose');
const s = new mongoose.Schema({ customerId: { type: String, required: true, index: true }, packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true } }, { timestamps: true });
s.index({ customerId: 1, packageId: 1 }, { unique: true });
module.exports = mongoose.models.Wishlist || mongoose.model('Wishlist', s);
