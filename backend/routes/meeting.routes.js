const express = require('express');
const multer = require('multer');
const { runWhisper } = require('../services/whisper.service');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Ensure folders exist
if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');
if (!fs.existsSync('output')) fs.mkdirSync('output');

// Multer config (KEEP extension!)
const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

// 🔥 FIXED: audio instead of file
router.post('/upload', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file uploaded' });
    }

    console.log('🎧 Uploaded:', req.file.path);

    const transcript = await runWhisper(req.file.path);
    res.json({ transcription: transcript });

  } catch (err) {
    console.error('❌ Transcription failed:', err);
    res.status(500).json({ error: err.toString() });
  }
});

module.exports = router;
