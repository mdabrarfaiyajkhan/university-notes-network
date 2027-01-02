
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Note = require('../models/Note');
const supabase = require('../config/supabase');

const BUCKET_NAME = 'notes';

// Escape special regex characters
const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// POST /api/notes
const uploadNote = async (req, res) => {
  let storedFileName = null;
  let createdNote = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a file',
      });
    }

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
      cleanSubject.length < 1 ||
      cleanSubject.length > 100 ||
      cleanDepartment.length < 1 ||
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

    const originalFileName = path.basename(req.file.originalname);
    const extension = path.extname(originalFileName).toLowerCase();

    storedFileName = `notes/${crypto.randomUUID()}${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(storedFileName, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (uploadError) {
      console.error('Supabase upload error:', uploadError.message);

      storedFileName = null;

      return res.status(500).json({
        success: false,
        message: 'Failed to upload file to storage',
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
      fileName: originalFileName,
      storedFileName,
      fileSize: req.file.size,
    });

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

    if (createdNote) {
      return res.status(201).json(createdNote);
    }

    if (storedFileName) {
      await supabase.storage
        .from(BUCKET_NAME)
        .remove([storedFileName])
        .catch((cleanupError) => {
          console.error('Storage cleanup error:', cleanupError.message);
        });
    }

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

    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .download(note.storedFileName);

    if (error || !data) {
      console.error('Supabase download error:', error?.message);

      return res.status(404).json({
        message: 'File not found in storage',
      });
    }

    const fileBuffer = Buffer.from(await data.arrayBuffer());

    note.downloadCount += 1;
    await note.save();

    return res
      .attachment(note.fileName)
      .send(fileBuffer);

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

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([note.storedFileName]);

    if (error) {
      console.error('Supabase delete error:', error.message);

      return res.status(500).json({
        message: 'Failed to delete file from storage',
      });
    }

    await note.deleteOne();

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
