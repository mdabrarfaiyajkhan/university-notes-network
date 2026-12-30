
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const Note = require('../models/Note');

// Safely remove an uploaded file
const removeUploadedFile = async (filePath) => {
  if (!filePath) return;

  await fs.promises.unlink(filePath).catch((error) => {
    if (error.code !== 'ENOENT') {
      console.error('File cleanup error:', error.message);
    }
  });
};

// Escape special regex characters
const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Validate file path stays inside uploads directory
const getSafeFilePath = (storedFileName) => {
  if (
    typeof storedFileName !== 'string' ||
    !storedFileName ||
    path.basename(storedFileName) !== storedFileName
  ) {
    return null;
  }

  const uploadDir = path.resolve(__dirname, '..', 'uploads');
  const filePath = path.resolve(uploadDir, storedFileName);
  const relativePath = path.relative(uploadDir, filePath);

  if (
    !relativePath ||
    relativePath.startsWith('..' + path.sep) ||
    path.isAbsolute(relativePath)
  ) {
    return null;
  }

  return filePath;
};

// POST /api/notes
const uploadNote = async (req, res) => {
  let savedFilePath = null;
  let createdNote = null;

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
      await removeUploadedFile(savedFilePath);
      savedFilePath = null;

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
      cleanSubject.length < 1 ||
      cleanSubject.length > 100 ||
      cleanDepartment.length < 1 ||
      cleanDepartment.length > 100 ||
      !Number.isInteger(cleanSemester) ||
      cleanSemester < 1 ||
      cleanSemester > 12
    ) {
      await removeUploadedFile(savedFilePath);
      savedFilePath = null;

      return res.status(400).json({
        success: false,
        message: 'Please provide valid note information',
      });
    }

    createdNote = await Note.create({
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

    // Keep the file because its database record now exists.
    savedFilePath = null;

    try {
      await createdNote.populate(
        'uploader',
        'name role department avatarInitials'
      );
    } catch (populateError) {
      console.error('Note populate error:', populateError.message);
    }

    return res.status(201).json(createdNote);
  } catch (error) {
    console.error('Note upload error:', error.message);

    // Do not delete a file whose database record was created.
    if (createdNote) {
      return res.status(201).json(createdNote);
    }

    await removeUploadedFile(savedFilePath);

    return res.status(
      error.name === 'ValidationError' ? 400 : 500
    ).json({
      success: false,
      message:
        error.name === 'ValidationError'
          ? error.message
          : 'Failed to upload note. Please try again.',
    });
  }
};

// GET /api/notes
const getNotes = async (req, res) => {
  try {
    const { search, subject, department, semester } = req.query;
    const filter = {};

    if (search) {
      const safeSearch = escapeRegex(
        String(search).trim().slice(0, 100)
      );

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
      const value = String(subject).trim().slice(0, 100);

      if (value) {
        filter.subject = new RegExp(escapeRegex(value), 'i');
      }
    }

    if (department) {
      const value = String(department).trim().slice(0, 100);

      if (value) {
        filter.department = new RegExp(escapeRegex(value), 'i');
      }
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

    return res.json(notes);
  } catch (error) {
    console.error('Fetch notes error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch notes',
    });
  }
};

// GET /api/notes/:id
const getNoteById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid note ID',
      });
    }

    const note = await Note.findById(req.params.id).populate(
      'uploader',
      'name role department avatarInitials'
    );

    if (!note) {
      return res.status(404).json({
        message: 'Note not found',
      });
    }

    return res.json(note);
  } catch (error) {
    console.error('Get note error:', error.message);

    return res.status(500).json({
      message: 'Failed to fetch note',
    });
  }
};

// GET /api/notes/:id/download
const downloadNote = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid note ID',
      });
    }

    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({
        message: 'Note not found',
      });
    }

    const filePath = getSafeFilePath(note.storedFileName);

    if (!filePath) {
      return res.status(400).json({
        message: 'Invalid file path',
      });
    }

    try {
      await fs.promises.access(filePath);
    } catch {
      return res.status(404).json({
        message: 'File missing from server',
      });
    }

    note.downloadCount += 1;
    await note.save();

    return res.download(filePath, note.fileName);
  } catch (error) {
    console.error('Download error:', error.message);

    return res.status(500).json({
      message: 'Failed to download note',
    });
  }
};

// DELETE /api/notes/:id
const deleteNote = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid note ID',
      });
    }

    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({
        message: 'Note not found',
      });
    }

    const isOwner =
      note.uploader.toString() === req.user._id.toString();

    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: 'You do not have permission to delete this note',
      });
    }

    const filePath = getSafeFilePath(note.storedFileName);

    await note.deleteOne();

    if (filePath) {
      await removeUploadedFile(filePath);
    }

    return res.json({
      message: 'Note deleted successfully',
    });
  } catch (error) {
    console.error('Delete note error:', error.message);

    return res.status(500).json({
      message: 'Failed to delete note',
    });
  }
};

module.exports = {
  uploadNote,
  getNotes,
  getNoteById,
  downloadNote,
  deleteNote,
};
