const path = require('path');
const fs = require('fs');
const Note = require('../models/Note');

// @route  POST /api/notes  (protected, multipart/form-data)
const uploadNote = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please attach a file' });
    }

    const { title, description, subject, department, semester } = req.body;

    if (!title || !subject || !department || !semester) {
      // clean up uploaded file since request is invalid
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ message: 'Title, subject, department, and semester are required' });
    }

    const note = await Note.create({
      title,
      description: description || '',
      subject,
      department,
      semester: Number(semester),
      uploader: req.user._id,
      fileName: req.file.originalname,
      storedFileName: req.file.filename,
      fileSize: req.file.size,
    });

    const populatedNote = await note.populate('uploader', 'name role department avatarInitials');

    res.status(201).json(populatedNote);
  } catch (error) {
    res.status(500).json({ message: 'Failed to upload note', error: error.message });
  }
};

// @route  GET /api/notes?search=&subject=&department=&semester=
const getNotes = async (req, res) => {
  try {
    const { search, subject, department, semester } = req.query;
    const filter = {};

    if (subject) filter.subject = new RegExp(subject, 'i');
    if (department) filter.department = new RegExp(department, 'i');
    if (semester) filter.semester = Number(semester);
    if (search) {
      filter.$or = [
        { title: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { subject: new RegExp(search, 'i') },
      ];
    }

    const notes = await Note.find(filter)
      .populate('uploader', 'name role department avatarInitials')
      .sort({ createdAt: -1 });

    res.json(notes);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch notes', error: error.message });
  }
};

// @route  GET /api/notes/:id
const getNoteById = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id).populate(
      'uploader',
      'name role department avatarInitials'
    );
    if (!note) return res.status(404).json({ message: 'Note not found' });
    res.json(note);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch note', error: error.message });
  }
};

// @route  GET /api/notes/:id/download
const downloadNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: 'Note not found' });

    const filePath = path.join(__dirname, '..', 'uploads', note.storedFileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File missing from server' });
    }

    note.downloadCount += 1;
    await note.save();

    res.download(filePath, note.fileName);
  } catch (error) {
    res.status(500).json({ message: 'Failed to download note', error: error.message });
  }
};

// @route  DELETE /api/notes/:id  (protected, owner only)
const deleteNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: 'Note not found' });

    if (note.uploader.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own notes' });
    }

    const filePath = path.join(__dirname, '..', 'uploads', note.storedFileName);
    fs.unlink(filePath, () => {}); // best-effort cleanup

    await note.deleteOne();
    res.json({ message: 'Note deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete note', error: error.message });
  }
};

module.exports = { uploadNote, getNotes, getNoteById, downloadNote, deleteNote };
