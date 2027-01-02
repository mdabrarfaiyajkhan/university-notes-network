
const multer = require('multer');
const path = require('path');
const { TextDecoder } = require('util');

const getFileTypeFromBuffer = async (buffer) => {
  const { fileTypeFromBuffer } = await import('file-type');
  return fileTypeFromBuffer(buffer);
};

const allowedTypes = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.ppt': ['application/vnd.ms-powerpoint'],
  '.pptx': ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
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

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (!allowedTypes[ext]?.includes(file.mimetype)) {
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

  if (ext === '.txt') {
    if (file.buffer.includes(0)) return false;

    try {
      new TextDecoder('utf-8', { fatal: true }).decode(file.buffer);
      return true;
    } catch {
      return false;
    }
  }

  const detectedType = await getFileTypeFromBuffer(file.buffer);

  return (
    detectedType &&
    expectedSignatures[ext]?.includes(detectedType.mime)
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

const upload = {
  single: (fieldName) => {
    const singleUpload = multerUpload.single(fieldName);

    return (req, res, next) => {
      singleUpload(req, res, async (error) => {
        if (error) {
          const status = error.code === 'LIMIT_FILE_SIZE'
            ? 413
            : error.status || 400;

          return res.status(status).json({
            success: false,
            message: error.code === 'LIMIT_FILE_SIZE'
              ? 'File size cannot exceed 50 MB'
              : error.message || 'File upload failed',
          });
        }

        if (!req.file) return next();

        try {
          const isValid = await validateFileContent(req.file);

          if (!isValid) {
            return res.status(400).json({
              success: false,
              message: 'File content does not match the selected file type.',
            });
          }

          return next();
        } catch (validationError) {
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
