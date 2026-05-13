const express = require('express');

const { protect } = require('../middleware/authMiddleware');

const {
  handleUpload
} = require('../middleware/uploadMiddleware');

const {
  jpgToPdf,
  pngToJpg,
  pdfMerge,
  compressImage,
  resizeImage,
  getHistory,
  downloadFile,
  cleanupTemp
} = require('../controllers/conversionController');

const router = express.Router();



// ===============================
// PUBLIC ROUTES
// ===============================

router.post(
  '/jpg-to-pdf',
  handleUpload('files'),
  jpgToPdf
);

router.post(
  '/png-to-jpg',
  handleUpload('files'),
  pngToJpg
);

router.post(
  '/pdf-merge',
  handleUpload('files'),
  pdfMerge
);

router.post(
  '/compress',
  handleUpload('files'),
  compressImage
);

router.post(
  '/resize',
  handleUpload('files'),
  resizeImage
);



// VERY IMPORTANT
// DOWNLOAD SHOULD BE PUBLIC
router.get(
  '/download/:filename',
  downloadFile
);



// ===============================
// PROTECTED ROUTES
// ===============================

router.get(
  '/history',
  protect,
  getHistory
);

router.delete(
  '/cleanup',
  protect,
  cleanupTemp
);

module.exports = router;