const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  uploadNote,
  getNotes,
  getNoteById,
  downloadNote,
  deleteNote,
} = require('../controllers/noteController');

router.get('/', getNotes);
router.post('/', protect, upload.single('file'), uploadNote);
router.get('/:id', getNoteById);
router.get('/:id/download', downloadNote);
router.delete('/:id', protect, deleteNote);

module.exports = router;
