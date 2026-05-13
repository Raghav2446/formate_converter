// ======================================================
// CONVERTIFY - COMPLETE WORKING FRONTEND
// script.js
// ======================================================

console.log("SCRIPT RUNNING");



// ======================================================
// API URL
// ======================================================
const API_BASE =
  'http://localhost:5000/api/conversions';



// ======================================================
// DOM ELEMENTS
// ======================================================
const fileInput =
  document.getElementById('fileInput');

const dropzone =
  document.getElementById('dropzone');

const fileListContainer =
  document.getElementById('fileListContainer');

const progressWrapper =
  document.getElementById('progressWrapper');

const progressFill =
  document.getElementById('progressFill');

const resultPanel =
  document.getElementById('resultPanel');

const downloadButtonsList =
  document.getElementById('downloadButtonsList');



// ======================================================
// GLOBAL FILE STORAGE
// ======================================================
let uploadedFiles = [];



// ======================================================
// UPDATE FILE UI
// ======================================================
function updateFileListUI() {

  fileListContainer.innerHTML =
    '';



  if (
    uploadedFiles.length === 0
  ) {

    fileListContainer.innerHTML =
      `
      <div style="
        padding:12px;
        color:#666;
      ">
        No files selected
      </div>
      `;

    return;
  }



  uploadedFiles.forEach(
    (file, index) => {

      const fileItem =
        document.createElement('div');



      fileItem.style.display =
        'flex';

      fileItem.style.justifyContent =
        'space-between';

      fileItem.style.alignItems =
        'center';

      fileItem.style.padding =
        '12px';

      fileItem.style.marginBottom =
        '10px';

      fileItem.style.background =
        '#f5f5f5';

      fileItem.style.borderRadius =
        '10px';



      // FILE NAME
      const fileName =
        document.createElement('span');



      fileName.innerHTML =
        `
        <i class="fas fa-file"></i>
        ${file.name}
        `;



      // REMOVE BUTTON
      const removeBtn =
        document.createElement('button');



      removeBtn.innerHTML =
        'Remove';



      removeBtn.style.border =
        'none';

      removeBtn.style.padding =
        '6px 12px';

      removeBtn.style.cursor =
        'pointer';

      removeBtn.style.borderRadius =
        '6px';



      removeBtn.onclick = () => {

        uploadedFiles.splice(
          index,
          1
        );

        updateFileListUI();

        hideResults();

      };



      fileItem.appendChild(
        fileName
      );

      fileItem.appendChild(
        removeBtn
      );

      fileListContainer.appendChild(
        fileItem
      );

    }
  );

}



// ======================================================
// HIDE RESULTS
// ======================================================
function hideResults() {

  resultPanel.style.display =
    'none';

  downloadButtonsList.innerHTML =
    '';

}



// ======================================================
// SHOW PROGRESS
// ======================================================
function showProgress() {

  progressWrapper.style.display =
    'block';

  progressFill.style.width =
    '0%';



  let width = 0;



  const interval =
    setInterval(() => {

      if (width >= 90) {

        clearInterval(
          interval
        );

      }

      else {

        width += 10;

        progressFill.style.width =
          `${width}%`;

      }

    }, 150);



  return interval;

}



// ======================================================
// COMPLETE PROGRESS
// ======================================================
function completeProgress(
  interval
) {

  clearInterval(interval);

  progressFill.style.width =
    '100%';



  setTimeout(() => {

    progressWrapper.style.display =
      'none';

    progressFill.style.width =
      '0%';

  }, 500);

}



// ======================================================
// FILE INPUT CHANGE
// ======================================================
fileInput.addEventListener(
  'change',
  (e) => {

    uploadedFiles =
      Array.from(
        e.target.files
      );



    console.log(
      "FILES:",
      uploadedFiles
    );



    updateFileListUI();

    hideResults();

  }
);



// ======================================================
// DROPZONE CLICK
// ======================================================
dropzone.addEventListener(
  'click',
  () => {

    fileInput.click();

  }
);



// ======================================================
// DRAG OVER
// ======================================================
dropzone.addEventListener(
  'dragover',
  (e) => {

    e.preventDefault();

    dropzone.style.borderColor =
      '#2563eb';

  }
);



// ======================================================
// DRAG LEAVE
// ======================================================
dropzone.addEventListener(
  'dragleave',
  () => {

    dropzone.style.borderColor =
      '#d1d5db';

  }
);



// ======================================================
// DROP FILES
// ======================================================
dropzone.addEventListener(
  'drop',
  (e) => {

    e.preventDefault();

    dropzone.style.borderColor =
      '#d1d5db';



    uploadedFiles =
      Array.from(
        e.dataTransfer.files
      );



    console.log(
      "DROPPED FILES:",
      uploadedFiles
    );



    updateFileListUI();

    hideResults();

  }
);



// ======================================================
// HANDLE CONVERSION
// ======================================================
async function handleConversion(
  conversionType
) {

  console.log(
    "STARTING CONVERSION..."
  );



  if (
    uploadedFiles.length === 0
  ) {

    alert(
      'Please upload files first'
    );

    return;
  }



  const progressInterval =
    showProgress();



  const formData =
    new FormData();



  uploadedFiles.forEach(
    file => {

      formData.append(
        'files',
        file
      );

    }
  );



  let endpoint = '';



  // JPG TO PDF
  if (
    conversionType ===
    'jpgToPdf'
  ) {

    endpoint =
      'jpg-to-pdf';

  }

  // PNG TO JPG
  else if (
    conversionType ===
    'pngToJpg'
  ) {

    endpoint =
      'png-to-jpg';

  }

  // PDF MERGE
  else if (
    conversionType ===
    'pdfMerge'
  ) {

    endpoint =
      'pdf-merge';

  }

  // COMPRESS
  else if (
    conversionType ===
    'imageCompressor'
  ) {

    endpoint =
      'compress';

  }

  // RESIZE
  else if (
    conversionType ===
    'resizeImage'
  ) {

    endpoint =
      'resize';

  }



  try {

    // API REQUEST
    const response =
      await fetch(
        `${API_BASE}/${endpoint}`,
        {
          method: 'POST',
          body: formData
        }
      );



    const data =
      await response.json();



    console.log(
      "BACKEND RESPONSE:",
      data
    );



    completeProgress(
      progressInterval
    );



    // ERROR
    if (!data.success) {

      alert(
        data.message ||
        'Conversion failed'
      );

      return;
    }



    let downloadLinks =
      [];



    // MULTIPLE FILES
    if (data.files) {

      downloadLinks =
        data.files;

    }

    // SINGLE FILE
    else if (
      data.file
    ) {

      downloadLinks =
        [data.file];

    }



    showDownloadButtons(
      downloadLinks
    );

  }

  catch (error) {

    console.log(error);

    completeProgress(
      progressInterval
    );

    alert(
      'Conversion failed'
    );

  }

}



// ======================================================
// SHOW DOWNLOAD BUTTONS
// ======================================================
function showDownloadButtons(
  links
) {

  console.log(
    "DOWNLOAD LINKS:",
    links
  );



  resultPanel.style.display =
    'block';



  resultPanel.style.visibility =
    'visible';



  downloadButtonsList.innerHTML =
    '';



  if (
    !links ||
    links.length === 0
  ) {

    downloadButtonsList.innerHTML =
      `
      <p>
        No converted files found
      </p>
      `;

    return;
  }



  links.forEach(
    (url, index) => {

      const btn =
        document.createElement(
          'button'
        );



      btn.className =
        'download-btn';



      btn.innerHTML =
        `
        <i class="fas fa-download"></i>
        Download File ${index + 1}
        `;



      btn.style.margin =
        '10px';



      btn.onclick = () => {

        console.log(
          "OPENING:",
          url
        );

        window.open(
          url,
          '_blank'
        );

      };



      downloadButtonsList.appendChild(
        btn
      );

    }
  );

}



// ======================================================
// BUTTON EVENTS
// ======================================================
document
  .querySelectorAll('.card')
  .forEach(card => {

    const conversionType =
      card.getAttribute(
        'data-convert'
      );



    const btn =
      card.querySelector(
        '.convert-btn'
      );



    btn.addEventListener(
      'click',
      () => {

        console.log(
          "BUTTON CLICKED"
        );

        handleConversion(
          conversionType
        );

      }
    );

  });



// ======================================================
// INITIALIZE
// ======================================================
updateFileListUI();