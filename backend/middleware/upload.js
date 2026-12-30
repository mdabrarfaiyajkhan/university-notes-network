
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { TextDecoder } = require('util');

// file-type v22 is ESM, so use dynamic import in CommonJS.
const getFileTypeFromFile = async (filePath) => {
  const { fileTypeFromFile } = await import('file-type');
  return fileTypeFromFile(filePath);
};

const uploadDir = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const allowedTypes = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword'],
  '.docx': [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  '.ppt': ['application/vnd.ms-powerpoint'],
  '.pptx': [
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ],
  '.txt': ['text/plain'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.png': ['image/png'],
};

const expectedSignatures = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/x-cfb'],
  '.ppt': ['application/x-cfb'],
  '.docx': ['application/zip'],
  '.pptx': ['application/zip'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.png': ['image/png'],
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `note-${crypto.randomUUID()}${ext}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedMimes = allowedTypes[ext];

  if (!allowedMimes || !allowedMimes.includes(file.mimetype)) {
    const error = new Error(
      'Unsupported file type. Allowed: PDF, DOC, DOCX, PPT, PPTX, TXT, JPG and PNG.'
    );
    error.status = 400;
    return cb(error);
  }

  cb(null, true);
};

const validateFileContent = async (file) => {
  const ext = path.extname(file.originalname).toLowerCase();

  // Validate plain text files as UTF-8.
  if (ext === '.txt') {
    const content = await fs.promises.readFile(file.path);

    if (content.includes(0)) {
      return false;
    }

    try {
      new TextDecoder('utf-8', { fatal: true }).decode(content);
      return true;
    } catch {
      return false;
    }
  }

  const detectedType = await getFileTypeFromFile(file.path);

  if (!detectedType) {
    return false;
  }

  const expectedMimes = expectedSignatures[ext];

  return (
    Array.isArray(expectedMimes) &&
    expectedMimes.includes(detectedType.mime)
  );
};

const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 1,
  },
});

const removeFile = async (filePath) => {
  if (!filePath) return;
  await fs.promises.unlink(filePath).catch(() => {});
};

const upload = {
  single: (fieldName) => {
    const singleUpload = multerUpload.single(fieldName);

    return (req, res, next) => {
      singleUpload(req, res, async (error) => {
        if (error) {
          if (req.file) {
            await removeFile(req.file.path);
          }

          const isFileTooLarge = error.code === 'LIMIT_FILE_SIZE';

          return res.status(
            isFileTooLarge ? 413 : (error.status || 400)
          ).json({
            success: false,
            message: isFileTooLarge
              ? 'File size cannot exceed 50 MB'
              : error.code === 'LIMIT_FILE_COUNT'
                ? 'Only one file can be uploaded'
                : error.message || 'File upload failed',
          });
        }

        if (!req.file) {
          return next();
        }

        try {
          const isValid = await validateFileContent(req.file);

          if (!isValid) {
            await removeFile(req.file.path);

            return res.status(400).json({
              success: false,
              message:
                'File content does not match the selected file type.',
            });
          }

          next();
        } catch (validationError) {
          await removeFile(req.file.path);

          console.error(
            'File validation error:',
            validationError.message
          );

          return res.status(400).json({
            success: false,
            message: 'Unable to validate uploaded file.',
          });
        }
      });
    };
  },
};

module.exports = upload;
