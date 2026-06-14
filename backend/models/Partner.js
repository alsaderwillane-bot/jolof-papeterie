const mongoose = require('mongoose');

const partnerSchema = new mongoose.Schema({
  name:        { type: String, required: [true, 'Le nom du partenaire est requis'], trim: true },
  logo:        { type: String, default: '' },
  website:     { type: String, default: '' },
  description: { type: String, default: '' },
  isActive:    { type: Boolean, default: true },
  order:       { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Partner', partnerSchema);
