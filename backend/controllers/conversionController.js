const sharp = require('sharp');
const { PDFDocument } = require('pdf-lib');
const PDFMerger = require('pdf-merger-js');
const fs = require('fs-extra');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const Conversion = require('../models/Conversion');

// Helper to delete uploaded files after conversion
const cleanupUploads = async (filePaths) => {
  for (const filePath of filePaths) {
    try { await fs.remove(filePath); } catch (err) { console.error(`Delete error: ${filePath}`, err); }
  }
};

// Helper to save conversion record in MongoDB
const saveConversionRecord = async (userId, conversionType, originalFilesInfo, convertedFilesInfo, status) => {
  const conversion = new Conversion({
    userId,
    conversionType,
    originalFiles: originalFilesInfo,
    convertedFiles: convertedFilesInfo,
    status
  });
  await conversion.save();
  return conversion;
};

// ---------- 1. JPG/PNG to PDF (FIXED: uses pdf-lib) ----------
const jpgToPdf = async (req, res, next) => {
  try {
    const files = req.files;
    if (!files || files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }

    const convertedFiles = [];
    const originalInfos = [];

    for (const file of files) {
      if (!file.mimetype.startsWith('image/')) {
        await cleanupUploads(files.map(f => f.path));
        return res.status(400).json({ message: `File ${file.originalname} is not an image` });
      }

      const imageBytes = await fs.readFile(file.path);
      const pdfDoc = await PDFDocument.create();

      let image;
      if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/jpg') {
        image = await pdfDoc.embedJpg(imageBytes);
      } else if (file.mimetype === 'image/png') {
        image = await pdfDoc.embedPng(imageBytes);
      } else {
        throw new Error(`Unsupported image type: ${file.mimetype}`);
      }

      const page = pdfDoc.addPage([image.width, image.height]);
      page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
      const pdfBytes = await pdfDoc.save();

      const outputFilename = `${uuidv4()}-${path.parse(file.originalname).name}.pdf`;
      const outputPath = path.join(__dirname, '../converted', outputFilename);
      await fs.writeFile(outputPath, pdfBytes);

      // Validate PDF header
      const buffer = await fs.readFile(outputPath);
      const header = buffer.slice(0, 4).toString();
      if (header !== '%PDF') {
        throw new Error('Generated PDF is invalid (header is not %PDF)');
      }

      const stats = await fs.stat(outputPath);
      convertedFiles.push({
        convertedName: outputFilename,
        size: stats.size,
        mimeType: 'application/pdf',
        storedPath: outputPath
      });

      originalInfos.push({
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        storedPath: file.path
      });
    }

    await saveConversionRecord(req.user._id, 'jpgToPdf', originalInfos, convertedFiles, 'completed');

    const downloadUrls = convertedFiles.map(cf => `/api/conversions/download/${cf.convertedName}`);
    res.json({
      message: 'Conversion successful',
      files: downloadUrls,
      convertedNames: convertedFiles.map(cf => cf.convertedName)
    });

    setTimeout(() => cleanupUploads(originalInfos.map(o => o.storedPath)), 1000);
  } catch (error) {
    console.error('JPG→PDF error:', error);
    if (req.files) await cleanupUploads(req.files.map(f => f.path));
    next(error);
  }
};

// ---------- 2. PNG to JPG (sharp works fine) ----------
const pngToJpg = async (req, res, next) => {
  try {
    const files = req.files;
    if (!files || files.length === 0) return res.status(400).json({ message: 'No files uploaded' });

    const convertedFiles = [];
    const originalInfos = [];

    for (const file of files) {
      if (!file.mimetype.includes('png')) {
        await cleanupUploads(files.map(f => f.path));
        return res.status(400).json({ message: `File ${file.originalname} is not PNG` });
      }

      const outputFilename = `${uuidv4()}-${path.parse(file.originalname).name}.jpg`;
      const outputPath = path.join(__dirname, '../converted', outputFilename);
      await sharp(file.path).jpeg({ quality: 90 }).toFile(outputPath);

      const stats = await fs.stat(outputPath);
      convertedFiles.push({
        convertedName: outputFilename,
        size: stats.size,
        mimeType: 'image/jpeg',
        storedPath: outputPath
      });
      originalInfos.push({
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        storedPath: file.path
      });
    }

    await saveConversionRecord(req.user._id, 'pngToJpg', originalInfos, convertedFiles, 'completed');
    const downloadUrls = convertedFiles.map(cf => `/api/conversions/download/${cf.convertedName}`);
    res.json({ message: 'Conversion successful', files: downloadUrls });
    setTimeout(() => cleanupUploads(originalInfos.map(o => o.storedPath)), 1000);
  } catch (error) {
    if (req.files) await cleanupUploads(req.files.map(f => f.path));
    next(error);
  }
};

// ---------- 3. PDF Merge ----------
const pdfMerge = async (req, res, next) => {
  try {
    const files = req.files;
    if (!files || files.length < 2) {
      return res.status(400).json({ message: 'At least two PDF files required' });
    }

    for (const file of files) {
      if (file.mimetype !== 'application/pdf') {
        await cleanupUploads(files.map(f => f.path));
        return res.status(400).json({ message: `File ${file.originalname} is not a PDF` });
      }
    }

    const merger = new PDFMerger();
    for (const file of files) await merger.add(file.path);

    const outputFilename = `${uuidv4()}-merged.pdf`;
    const outputPath = path.join(__dirname, '../converted', outputFilename);
    await merger.save(outputPath);

    const stats = await fs.stat(outputPath);
    const convertedInfo = [{
      convertedName: outputFilename,
      size: stats.size,
      mimeType: 'application/pdf',
      storedPath: outputPath
    }];
    const originalInfos = files.map(f => ({
      originalName: f.originalname,
      size: f.size,
      mimeType: f.mimetype,
      storedPath: f.path
    }));

    await saveConversionRecord(req.user._id, 'pdfMerge', originalInfos, convertedInfo, 'completed');
    res.json({ message: 'PDFs merged successfully', file: `/api/conversions/download/${outputFilename}` });
    setTimeout(() => cleanupUploads(originalInfos.map(o => o.storedPath)), 1000);
  } catch (error) {
    if (req.files) await cleanupUploads(req.files.map(f => f.path));
    next(error);
  }
};

// ---------- 4. Image Compression ----------
const compressImage = async (req, res, next) => {
  try {
    const files = req.files;
    const quality = parseInt(req.body.quality) || 70;
    if (!files || files.length === 0) return res.status(400).json({ message: 'No files uploaded' });

    const convertedFiles = [];
    const originalInfos = [];

    for (const file of files) {
      if (!file.mimetype.startsWith('image/')) {
        await cleanupUploads(files.map(f => f.path));
        return res.status(400).json({ message: `File ${file.originalname} is not an image` });
      }

      const ext = path.extname(file.originalname);
      const outputFilename = `${uuidv4()}-compressed${ext}`;
      const outputPath = path.join(__dirname, '../converted', outputFilename);
      await sharp(file.path).jpeg({ quality }).toFile(outputPath);

      const stats = await fs.stat(outputPath);
      convertedFiles.push({
        convertedName: outputFilename,
        size: stats.size,
        mimeType: file.mimetype,
        storedPath: outputPath
      });
      originalInfos.push({
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        storedPath: file.path
      });
    }

    await saveConversionRecord(req.user._id, 'imageCompress', originalInfos, convertedFiles, 'completed');
    const downloadUrls = convertedFiles.map(cf => `/api/conversions/download/${cf.convertedName}`);
    res.json({ message: 'Compression completed', files: downloadUrls });
    setTimeout(() => cleanupUploads(originalInfos.map(o => o.storedPath)), 1000);
  } catch (error) {
    if (req.files) await cleanupUploads(req.files.map(f => f.path));
    next(error);
  }
};

// ---------- 5. Image Resize ----------
const resizeImage = async (req, res, next) => {
  try {
    const files = req.files;
    const width = parseInt(req.body.width) || 800;
    const height = req.body.height ? parseInt(req.body.height) : null;
    if (!files || files.length === 0) return res.status(400).json({ message: 'No files uploaded' });

    const convertedFiles = [];
    const originalInfos = [];

    for (const file of files) {
      if (!file.mimetype.startsWith('image/')) {
        await cleanupUploads(files.map(f => f.path));
        return res.status(400).json({ message: `File ${file.originalname} is not an image` });
      }

      const ext = path.extname(file.originalname);
      const outputFilename = `${uuidv4()}-resized${ext}`;
      const outputPath = path.join(__dirname, '../converted', outputFilename);
      await sharp(file.path).resize(width, height, { fit: 'inside' }).toFile(outputPath);

      const stats = await fs.stat(outputPath);
      convertedFiles.push({
        convertedName: outputFilename,
        size: stats.size,
        mimeType: file.mimetype,
        storedPath: outputPath
      });
      originalInfos.push({
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        storedPath: file.path
      });
    }

    await saveConversionRecord(req.user._id, 'imageResize', originalInfos, convertedFiles, 'completed');
    const downloadUrls = convertedFiles.map(cf => `/api/conversions/download/${cf.convertedName}`);
    res.json({ message: 'Resizing completed', files: downloadUrls });
    setTimeout(() => cleanupUploads(originalInfos.map(o => o.storedPath)), 1000);
  } catch (error) {
    if (req.files) await cleanupUploads(req.files.map(f => f.path));
    next(error);
  }
};

// ---------- 6. Get conversion history ----------
const getHistory = async (req, res, next) => {
  try {
    const history = await Conversion.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    next(error);
  }
};

// ---------- 7. Download file (FIXED headers for PDF) ----------
const downloadFile = async (req, res, next) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, '../converted', filename);
    if (await fs.pathExists(filePath)) {
      const ext = path.extname(filename).toLowerCase();
      let contentType = 'application/octet-stream';
      if (ext === '.pdf') contentType = 'application/pdf';
      else if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';
      else if (ext === '.png') contentType = 'image/png';

      // Allow cross-origin
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Content-Type', contentType);
      // Inline for PDF so browser displays, else download
      if (ext === '.pdf') {
        res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
      } else {
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      }
      res.sendFile(filePath);
    } else {
      res.status(404).json({ message: 'File not found' });
    }
  } catch (error) {
    next(error);
  }
};

// ---------- 8. Cleanup temporary uploads ----------
const cleanupTemp = async (req, res, next) => {
  try {
    const uploadDir = path.join(__dirname, '../uploads');
    await fs.emptyDir(uploadDir);
    res.json({ message: 'Temporary uploads cleaned up' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  jpgToPdf,
  pngToJpg,
  pdfMerge,
  compressImage,
  resizeImage,
  getHistory,
  downloadFile,
  cleanupTemp
};