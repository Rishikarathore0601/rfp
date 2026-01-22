const express = require('express');
const multer = require('multer');
const { runWhisper } = require('../services/whisper.service');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Ensure folders exist
if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');
if (!fs.existsSync('output')) fs.mkdirSync('output');

// In-memory job tracking with auto-cleanup
const jobs = new Map();

// Clean up completed jobs after 30 minutes
const CLEANUP_INTERVAL = 30 * 60 * 1000; // 30 minutes
setInterval(() => {
  const now = Date.now();
  let cleaned = 0;
  
  for (const [jobId, job] of jobs.entries()) {
    if (job.status !== 'processing' && (now - job.timestamp) > CLEANUP_INTERVAL) {
      jobs.delete(jobId);
      cleaned++;
    }
  }
  
  if (cleaned > 0) {
    console.log(`🧹 Cleaned up ${cleaned} old jobs`);
  }
}, CLEANUP_INTERVAL);

// Multer config with file size limit
const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 500 * 1024 * 1024 } // 500MB limit
});

// 🔥 UPLOAD - Returns immediately with job ID
router.post('/upload', upload.single('audio'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file uploaded' });
    }

    const jobId = Date.now().toString();
    console.log('🎧 Uploaded:', req.file.filename, 'Size:', req.file.size, 'JobID:', jobId);

    // Mark job as processing
    jobs.set(jobId, { 
      status: 'processing', 
      file: req.file.path, 
      transcript: null, 
      error: null,
      timestamp: Date.now(),
      startedAt: Date.now()
    });

    // Start transcription in background (don't wait!)
    runWhisper(req.file.path)
      .then(transcript => {
        const job = jobs.get(jobId);
        if (job) {
          job.status = 'completed';
          job.transcript = transcript;
          job.completedAt = Date.now();
          const duration = (job.completedAt - job.startedAt) / 1000;
          console.log(`✅ Transcription completed for job ${jobId} in ${duration.toFixed(1)}s`);
        }
      })
      .catch(err => {
        const job = jobs.get(jobId);
        if (job) {
          job.status = 'failed';
          job.error = err.toString();
          job.failedAt = Date.now();
          console.error('❌ Transcription failed for job:', jobId, err);
        }
      });

    // Return immediately with job ID
    res.json({ 
      jobId, 
      status: 'processing', 
      message: 'Transcription started. Poll status endpoint for progress.' 
    });

  } catch (err) {
    console.error('❌ Upload failed:', err);
    res.status(500).json({ error: err.toString() });
  }
});

// 📊 CHECK STATUS - Get transcript when ready (Non-blocking)
router.get('/status/:jobId', (req, res) => {
  const { jobId } = req.params;
  const job = jobs.get(jobId);

  if (!job) {
    return res.status(404).json({ error: 'Job not found or expired' });
  }

  if (job.status === 'processing') {
    return res.json({ 
      status: 'processing', 
      message: 'Still transcribing...',
      elapsed: Math.round((Date.now() - job.startedAt) / 1000)
    });
  }

  if (job.status === 'failed') {
    return res.json({ status: 'failed', error: job.error });
  }

  // Return transcript when completed
  res.json({ status: 'completed', transcription: job.transcript });
});

// 🤖 QUICK SUMMARY GENERATOR - Local & Fast
router.post('/summarize', (req, res) => {
  try {
    const { transcript } = req.body;

    if (!transcript) {
      return res.status(400).json({ error: 'Transcript is required' });
    }

    // Quick extractive summarization (no API needed - INSTANT!)
    const summary = generateQuickSummary(transcript);
    
    res.json({ summary });

  } catch (err) {
    console.error('❌ Summary failed:', err);
    res.status(500).json({ error: 'Failed to generate summary' });
  }
});

// Fast local summarization function
function generateQuickSummary(transcript) {
  // Split into sentences
  const sentences = transcript.match(/[^.!?]+[.!?]+/g) || [transcript];
  
  if (sentences.length === 0) return 'No content to summarize';

  // Extract key sentences (first, important keywords)
  const keywordPatterns = [
    /\bdecid[a-z]*\b/gi,
    /\bapprove[a-z]*\b/gi,
    /\bassign[a-z]*\b/gi,
    /\bdeadline\b/gi,
    /\baction item[s]?\b/gi,
    /\bnext step[s]?\b/gi,
    /\brequirement[s]?\b/gi,
    /\bdiscuss[a-z]*\b/gi,
    /\bagreed?\b/gi,
    /\bplanned?\b/gi
  ];

  const scoredSentences = sentences.map((sentence, idx) => {
    let score = 0;
    
    // Score based on keywords
    keywordPatterns.forEach(pattern => {
      if (pattern.test(sentence)) score += 3;
    });
    
    // Score position (first sentences are often important)
    if (idx < 3) score += 1;
    
    // Penalize very short sentences
    if (sentence.trim().length < 20) score -= 2;
    
    return { sentence: sentence.trim(), score };
  });

  // Get top 5-7 sentences
  const numSentences = Math.min(7, Math.ceil(sentences.length * 0.4));
  const topSentences = scoredSentences
    .sort((a, b) => b.score - a.score)
    .slice(0, numSentences)
    .sort((a, b) => scoredSentences.indexOf(a) - scoredSentences.indexOf(b))
    .map(s => s.sentence);

  // Extract action items and decisions
  const actionItems = sentences.filter(s => 
    /\bassign|john|sarah|team|will|should|need|must|todo|action/gi.test(s)
  ).slice(0, 3);

  const decisions = sentences.filter(s =>
    /\bdecid|approv|agreed|approved|confirm|final|set/gi.test(s)
  ).slice(0, 3);

  // Build summary
  let summary = 'MEETING SUMMARY\n\n';
  summary += '📋 KEY POINTS:\n';
  topSentences.forEach(s => {
    summary += `• ${s.trim()}\n`;
  });

  if (decisions.length > 0) {
    summary += '\n✅ DECISIONS MADE:\n';
    decisions.forEach(d => {
      summary += `• ${d.trim()}\n`;
    });
  }

  if (actionItems.length > 0) {
    summary += '\n📌 ACTION ITEMS:\n';
    actionItems.forEach(a => {
      summary += `• ${a.trim()}\n`;
    });
  }

  summary += '\n✓ Summary generated successfully!';
  
  return summary;
}

module.exports = router;
