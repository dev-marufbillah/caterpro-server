const mongoose = require('mongoose');
const s = new mongoose.Schema({ name: String, role: String, rating: Number, comment: String, image: String, isActive: { type: Boolean, default: true } }, { timestamps: true });
module.exports = mongoose.models.Testimonial || mongoose.model('Testimonial', s);
