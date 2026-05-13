// ======================================================
// backend/controllers/conversionController.js
// COMPLETE WORKING VERSION
// ======================================================

const sharp = require('sharp');

const fs = require('fs-extra');

const path = require('path');

const { PDFDocument } = require('pdf-lib');

const PDFMerger = require('pdf-merger-js');

const { v4: uuidv4 } = require('uuid');



// ======================================================
// CREATE FOLDERS
// ======================================================
const uploadsDir =
  path.join(__dirname, '../uploads');

const convertedDir =
  path.join(__dirname, '../converted');



fs.ensureDirSync(uploadsDir);

fs.ensureDirSync(convertedDir);



// ======================================================
// JPG / PNG TO PDF
// ======================================================
const jpgToPdf = async (
  req,
  res
) => {

  try {

    console.log(
      "JPG TO PDF STARTED"
    );



    if (
      !req.files ||
      req.files.length === 0
    ) {

      return res.status(400).json({
        success: false,
        message: 'No files uploaded'
      });

    }



    const generatedFiles = [];



    for (const file of req.files) {

      console.log(
        "PROCESSING:",
        file.originalname
      );



      const imageBytes =
        await fs.readFile(file.path);



      const pdfDoc =
        await PDFDocument.create();



      let image;



      // JPG
      if (
        file.mimetype === 'image/jpeg' ||
        file.mimetype === 'image/jpg'
      ) {

        image =
          await pdfDoc.embedJpg(
            imageBytes
          );

      }

      // PNG
      else if (
        file.mimetype === 'image/png'
      ) {

        image =
          await pdfDoc.embedPng(
            imageBytes
          );

      }

      else {

        return res.status(400).json({
          success: false,
          message: 'Only JPG & PNG allowed'
        });

      }



      const dims =
        image.scale(1);



      const page =
        pdfDoc.addPage([
          dims.width,
          dims.height
        ]);



      page.drawImage(image, {
        x: 0,
        y: 0,
        width: dims.width,
        height: dims.height
      });



      const pdfBytes =
        await pdfDoc.save();



      const filename =
        `${uuidv4()}.pdf`;



      const outputPath =
        path.join(
          convertedDir,
          filename
        );



      await fs.writeFile(
        outputPath,
        pdfBytes
      );



      console.log(
        "PDF SAVED:",
        outputPath
      );



      generatedFiles.push(
        `http://localhost:5000/api/conversions/download/${filename}`
      );

    }



    return res.status(200).json({
      success: true,
      files: generatedFiles
    });

  }

  catch (error) {

    console.log(error);

    return res.status(500).json({
      success: false,
      message: 'JPG to PDF failed'
    });

  }

};



// ======================================================
// PNG TO JPG
// ======================================================
const pngToJpg = async (
  req,
  res
) => {

  try {

    if (
      !req.files ||
      req.files.length === 0
    ) {

      return res.status(400).json({
        success: false,
        message: 'No PNG uploaded'
      });

    }



    const generatedFiles = [];



    for (const file of req.files) {

      const filename =
        `${uuidv4()}.jpg`;



      const outputPath =
        path.join(
          convertedDir,
          filename
        );



      await sharp(file.path)
        .jpeg({ quality: 100 })
        .toFile(outputPath);



      generatedFiles.push(
        `http://localhost:5000/api/conversions/download/${filename}`
      );

    }



    return res.status(200).json({
      success: true,
      files: generatedFiles
    });

  }

  catch (error) {

    console.log(error);

    return res.status(500).json({
      success: false,
      message: 'PNG to JPG failed'
    });

  }

};



// ======================================================
// PDF MERGE
// ======================================================
const pdfMerge = async (
  req,
  res
) => {

  try {

    if (
      !req.files ||
      req.files.length < 2
    ) {

      return res.status(400).json({
        success: false,
        message: 'Upload at least 2 PDFs'
      });

    }



    const merger =
      new PDFMerger();



    for (const file of req.files) {

      await merger.add(file.path);

    }



    const filename =
      `${uuidv4()}-merged.pdf`;



    const outputPath =
      path.join(
        convertedDir,
        filename
      );



    await merger.save(
      outputPath
    );



    return res.status(200).json({
      success: true,
      file:
        `http://localhost:5000/api/conversions/download/${filename}`
    });

  }

  catch (error) {

    console.log(error);

    return res.status(500).json({
      success: false,
      message: 'PDF merge failed'
    });

  }

};



// ======================================================
// IMAGE COMPRESSOR
// ======================================================
const compressImage = async (
  req,
  res
) => {

  try {

    if (
      !req.files ||
      req.files.length === 0
    ) {

      return res.status(400).json({
        success: false,
        message: 'No image uploaded'
      });

    }



    const generatedFiles = [];



    for (const file of req.files) {

      const filename =
        `${uuidv4()}-compressed.jpg`;



      const outputPath =
        path.join(
          convertedDir,
          filename
        );



      await sharp(file.path)
        .jpeg({
          quality: 50
        })
        .toFile(outputPath);



      generatedFiles.push(
        `http://localhost:5000/api/conversions/download/${filename}`
      );

    }



    return res.status(200).json({
      success: true,
      files: generatedFiles
    });

  }

  catch (error) {

    console.log(error);

    return res.status(500).json({
      success: false,
      message: 'Compression failed'
    });

  }

};



// ======================================================
// RESIZE IMAGE
// ======================================================
const resizeImage = async (
  req,
  res
) => {

  try {

    if (
      !req.files ||
      req.files.length === 0
    ) {

      return res.status(400).json({
        success: false,
        message: 'No image uploaded'
      });

    }



    const generatedFiles = [];



    for (const file of req.files) {

      const filename =
        `${uuidv4()}-resized.jpg`;



      const outputPath =
        path.join(
          convertedDir,
          filename
        );



      await sharp(file.path)
        .resize({
          width: 1200
        })
        .toFile(outputPath);



      generatedFiles.push(
        `http://localhost:5000/api/conversions/download/${filename}`
      );

    }



    return res.status(200).json({
      success: true,
      files: generatedFiles
    });

  }

  catch (error) {

    console.log(error);

    return res.status(500).json({
      success: false,
      message: 'Resize failed'
    });

  }

};



// ======================================================
// DOWNLOAD FILE
// ======================================================
const downloadFile = async (
  req,
  res
) => {

  try {

    const filename =
      req.params.filename;



    const filePath =
      path.join(
        convertedDir,
        filename
      );



    const exists =
      await fs.pathExists(
        filePath
      );



    if (!exists) {

      return res.status(404).json({
        success: false,
        message: 'File not found'
      });

    }



    console.log(
      "DOWNLOADING:",
      filePath
    );



    return res.download(
      filePath
    );

  }

  catch (error) {

    console.log(error);

    return res.status(500).json({
      success: false,
      message: 'Download failed'
    });

  }

};



// ======================================================
// CLEAN TEMP
// ======================================================
const cleanupTemp = async (
  req,
  res
) => {

  try {

    await fs.emptyDir(
      uploadsDir
    );



    return res.status(200).json({
      success: true,
      message: 'Uploads cleaned'
    });

  }

  catch (error) {

    console.log(error);

    return res.status(500).json({
      success: false,
      message: 'Cleanup failed'
    });

  }

};



// ======================================================
// GET HISTORY
// ======================================================
const getHistory = async (
  req,
  res
) => {

  return res.status(200).json({
    success: true,
    history: []
  });

};



// ======================================================
// EXPORTS
// ======================================================
module.exports = {
  jpgToPdf,
  pngToJpg,
  pdfMerge,
  compressImage,
  resizeImage,
  downloadFile,
  cleanupTemp,
  getHistory
};