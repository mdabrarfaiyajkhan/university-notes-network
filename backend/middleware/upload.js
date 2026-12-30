
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const FileType = require('file-type');
const { TextDecoder } = require('util');

const uploadDir = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Allowed extensions and MIME types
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

// Expected file signatures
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

// Storage configuration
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

// Initial extension and MIME validation
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedMimes = allowedTypes[ext];

  if (!allowedMimes || !allowedMimes.includes(file.mimetype)) {
    const error = new Error('Unsupported file type.');
    error.status = 400;
    return cb(error);
  }

  cb(null, true);
};

// Validate actual file content
const validateFileContent = async (file) => {
  const ext = path.extname(file.originalname).toLowerCase();

  // Plain text files do not have a standard file signature.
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

  const detectedType = await FileType.fromFile(file.path);

  if (!detectedType) {
    return false;
  }

  const expectedMimes = expectedSignatures[ext];

  return (
    Array.isArray(expectedMimes) &&
    expectedMimes.includes(detectedType.mime)
  );
};

// Multer configuration
const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
});

// Cleanup helper
const removeFile = async (filePath) => {
  if (!filePath) return;

  await fs.promises.unlink(filePath).catch(() => {});
};

// Export upload middleware
const upload = {
  single: (fieldName) => {
    const singleUpload = multerUpload.single(fieldName);

    return (req, res, next) => {
      singleUpload(req, res, async (error) => {
        if (error) {
          if (req.file) {
            await removeFile(req.file.path);
          }

          return res.status(error.status || 400).json({
            success: false,
            message:
              error.code === 'LIMIT_FILE_SIZE'
                ? 'File size cannot exceed 10 MB'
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
              message: 'File content does not match the selected file type.',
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
