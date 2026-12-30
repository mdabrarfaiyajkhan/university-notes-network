
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const Note = require('../models/Note');

// Escape special regex characters supplied by users
const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @route POST /api/notes
const uploadNote = async (req, res) => {
  let savedFilePath = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a file',
      });
    }

    savedFilePath = req.file.path;

    const { title, description, subject, department, semester } = req.body;

    if (!title || !subject || !department || !semester) {
      return res.status(400).json({
        success: false,
        message: 'Title, subject, department, and semester are required',
      });
    }

    const cleanTitle = String(title).trim();
    const cleanSubject = String(subject).trim();
    const cleanDepartment = String(department).trim();
    const cleanSemester = Number(semester);

    if (
      cleanTitle.length < 2 ||
      cleanTitle.length > 150 ||
      cleanSubject.length > 100 ||
      cleanDepartment.length > 100 ||
      !Number.isInteger(cleanSemester) ||
      cleanSemester < 1 ||
      cleanSemester > 12
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid note information',
      });
    }

    const note = await Note.create({ 
      const note = await Note.create({
  title: cleanTitle,
  description:
    typeof description === 'string'
      ? description.trim().slice(0, 2000)
      : '',
  subject: cleanSubject,
  department: cleanDepartment,
  semester: cleanSemester,
  uploader: req.user._id,
  fileName: path.basename(req.file.originalname),
  storedFileName: req.file.filename,
  fileSize: req.file.size,
});

savedFilePath = null;

const populatedNote = await note.populate(
  'uploader',
  'name role department avatarInitials'
);

res.status(201).json(populatedNote);
      title: cleanTitle,
      description:
        typeof description === 'string'
          ? description.trim().slice(0, 2000)
          : '',
      subject: cleanSubject,
      department: cleanDepartment,
      semester: cleanSemester,
      uploader: req.user._id,
      fileName: path.basename(req.file.originalname),
      storedFileName: req.file.filename,
      fileSize: req.file.size,
    });

    const populatedNote = await note.populate(
      'uploader',
      'name role department avatarInitials'
    );

    res.status(201).json(populatedNote);

  } catch (error) {
    console.error('Note upload error:', error.message);

    // Remove uploaded file if database operation fails
    if (savedFilePath) {
      await fs.promises.unlink(savedFilePath).catch(() => {});
    }

    res.status(500).json({
      success: false,
      message: 'Failed to upload note. Please try again.',
    });
  }
};

// @route GET /api/notes
const getNotes = async (req, res) => {
  try {
    const { search, subject, department, semester } = req.query;
    const filter = {};

    if (search) {
      const safeSearch = escapeRegex(String(search).trim().slice(0, 100));

      if (safeSearch) {
        const regex = new RegExp(safeSearch, 'i');

        filter.$or = [
          { title: regex },
          { description: regex },
          { subject: regex },
        ];
      }
    }

    if (subject) {
      filter.subject = new RegExp(
        escapeRegex(String(subject).trim().slice(0, 100)),
        'i'
      );
    }

    if (department) {
      filter.department = new RegExp(
        escapeRegex(String(department).trim().slice(0, 100)),
        'i'
      );
    }

    if (semester) {
      const semesterNumber = Number(semester);

      if (
        !Number.isInteger(semesterNumber) ||
        semesterNumber < 1 ||
        semesterNumber > 12
      ) {
        return res.status(400).json({
          success: false,
          message: 'Invalid semester filter',
        });
      }

      filter.semester = semesterNumber;
    }

    const notes = await Note.find(filter)
      .populate('uploader', 'name role department avatarInitials')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json(notes);

  } catch (error) {
    console.error('Fetch notes error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Failed to fetch notes',
    });
  }
};

// @route GET /api/notes/:id
const getNoteById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID' });
    }

    const note = await Note.findById(req.params.id).populate(
      'uploader',
      'name role department avatarInitials'
    );

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    res.json(note);

  } catch (error) {
    console.error('Get note error:', error.message);
    res.status(500).json({ message: 'Failed to fetch note' });
  }
};

// @route GET /api/notes/:id/download
const downloadNote = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID' });
    }

    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const uploadDir = path.resolve(__dirname, '..', 'uploads');
    const filePath = path.resolve(uploadDir, note.storedFileName);

    // Prevent path traversal
    if (!filePath.startsWith(uploadDir + path.sep)) {
      return res.status(400).json({ message: 'Invalid file path' });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: 'File missing from server',
      });
    }

    note.downloadCount += 1;
    await note.save();

    res.download(filePath, note.fileName);

  } catch (error) {
    console.error('Download error:', error.message);
    res.status(500).json({ message: 'Failed to download note' });
  }
};

// @route DELETE /api/notes/:id
const deleteNote = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID' });
    }

    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const isOwner =
      note.uploader.toString() === req.user._id.toString();

    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: 'You do not have permission to delete this note',
      });
    }

    const uploadDir = path.resolve(__dirname, '..', 'uploads');
    const filePath = path.resolve(uploadDir, note.storedFileName);

    await note.deleteOne();

    if (filePath.startsWith(uploadDir + path.sep)) {
      await fs.promises.unlink(filePath).catch((error) => {
        console.error('File cleanup error:', error.message);
      });
    }

    res.json({ message: 'Note deleted successfully' });

  } catch (error) {
    console.error('Delete note error:', error.message);
    res.status(500).json({ message: 'Failed to delete note' });
  }
};

module.exports = {
  uploadNote,
  getNotes,
  getNoteById,
  downloadNote,
  deleteNote,
};
