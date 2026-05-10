const mongoose = require('mongoose');

const conversionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  conversionType: {
    type: String,
    enum: ['jpgToPdf', 'pngToJpg', 'pdfMerge', 'imageCompress', 'imageResize'],
    required: true
  },
  originalFiles: [{
    originalName: String,
    size: Number,
    mimeType: String,
    storedPath: String
  }],
  convertedFiles: [{
    convertedName: String,
    size: Number,
    mimeType: String,
    storedPath: String
  }],
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Conversion', conversionSchema);