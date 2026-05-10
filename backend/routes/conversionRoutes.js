const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { handleUpload } = require('../middleware/uploadMiddleware');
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

router.use(protect);

router.post('/jpg-to-pdf', handleUpload('files'), jpgToPdf);
router.post('/png-to-jpg', handleUpload('files'), pngToJpg);
router.post('/pdf-merge', handleUpload('files'), pdfMerge);
router.post('/compress', handleUpload('files'), compressImage);
router.post('/resize', handleUpload('files'), resizeImage);

router.get('/history', getHistory);
router.get('/download/:filename', downloadFile);
router.delete('/cleanup', cleanupTemp);

module.exports = router;