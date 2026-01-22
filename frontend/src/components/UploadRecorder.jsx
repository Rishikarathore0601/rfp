import { useState, useRef } from 'react';
import axios from 'axios';

export default function UploadRecorder() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [summary, setSummary] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelect = (file) => {
    if (file) {
      setSelectedFile(file);
      setError('');
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFileSelect(files[0]);
    }
  };

  const handleInputChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const uploadFile = async () => {
    if (!selectedFile) {
      setError('Please select a file first');
      return;
    }

    setLoading(true);
    setError('');
    const formData = new FormData();
    formData.append('audio', selectedFile);

    try {
      // Step 1: Upload file and get job ID
      const uploadRes = await axios.post(
        'https://rfp-jh7p.onrender.com/api/meeting/upload',
        formData,
        { 
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 10000 // 10s timeout
        }
      );

      const jobId = uploadRes.data.jobId;
      console.log('📤 Upload successful. Job ID:', jobId);
      setError('⏳ Processing transcription...');

      // Step 2: Poll for transcript with adaptive intervals
      let completed = false;
      let attempts = 0;
      const maxAttempts = 600; // 10 minutes max
      let pollInterval = 300; // Start at 300ms for fast response

      while (!completed && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, pollInterval));
        attempts++;

        // Adaptive polling: slower after 30 seconds
        if (attempts > 100) pollInterval = 1000; // 1s after 30s
        if (attempts > 300) pollInterval = 2000; // 2s after 5 mins

        try {
          const statusRes = await axios.get(
            `https://rfp-jh7p.onrender.com/api/meeting/status/${jobId}`,
            { timeout: 5000 } // 5s timeout for status check
          );

          if (statusRes.data.status === 'completed') {
            setTranscript(statusRes.data.transcription);
            setSummary('');
            setSelectedFile(null);
            setError('');
            completed = true;
            console.log('✅ Transcription complete!');
          } else if (statusRes.data.status === 'failed') {
            setError('❌ Transcription failed: ' + statusRes.data.error);
            completed = true;
          } else {
            // Show progress
            const progressPercent = Math.min((attempts / maxAttempts) * 100, 95);
            setError(`⏳ Processing... ${Math.round(progressPercent)}%`);
          }
        } catch (err) {
          console.error('Status check error:', err);
          // Retry silently on timeout
        }
      }

      if (!completed) {
        setError('⚠️ Transcription timed out. Please try a shorter file.');
      }
    } catch (err) {
      console.error('Upload error:', err);
      if (err.code === 'ECONNABORTED') {
        setError('⚠️ Upload timeout. Please try again with a smaller file.');
      } else {
        setError('❌ Failed to upload file. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(transcript);
    alert('Transcript copied to clipboard!');
  };

  const downloadTranscript = () => {
    const element = document.createElement('a');
    const file = new Blob([transcript], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `transcript-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const generateAISummary = async () => {
    if (!transcript) return;
    
    setSummaryLoading(true);
    try {
      const res = await axios.post(
        'https://rfp-jh7p.onrender.com/api/meeting/summarize',
        { transcript },
        { headers: { 'Content-Type': 'application/json' } }
      );
      
      setSummary(res.data.summary || res.data);
    } catch (err) {
      console.error('Summary error:', err);
      setError('Failed to generate AI summary. Please try again.');
    } finally {
      setSummaryLoading(false);
    }
  };

  const downloadSummary = () => {
    const element = document.createElement('a');
    const file = new Blob([summary], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `summary-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div>
      {error && (
        <div className="alert alert-error">
          ⚠️ {error}
        </div>
      )}

      <div className="file-upload">
        <div
          className={`file-input-label ${dragActive ? 'dragging' : ''}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="file-icon">📁</div>
          <div>
            <strong>Click to upload</strong> or drag and drop
          </div>
          <div style={{ fontSize: '0.9rem', marginTop: '0.5rem', opacity: 0.7 }}>
            MP3, WAV, M4A, MP4 or any audio/video format
          </div>
        </div>
        <div className="file-input-wrapper">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,video/*"
            onChange={handleInputChange}
          />
        </div>
      </div>

      {selectedFile && (
        <div className="file-name">
          ✓ Selected: {selectedFile.name}
        </div>
      )}

      {selectedFile && (
        <div className="recording-controls" style={{ marginTop: '1.5rem' }}>
          <button 
            className="btn btn-success btn-lg" 
            onClick={uploadFile}
            disabled={loading}
          >
            {loading ? (
              <>
                <div className="spinner"></div>
                Uploading...
              </>
            ) : (
              <>
                <span className="btn-icon">⬆️</span>
                Upload & Transcribe
              </>
            )}
          </button>
        </div>
      )}

      {loading && !selectedFile && (
        <div className="loading" style={{ justifyContent: 'center', marginTop: '2rem' }}>
          <div className="spinner"></div>
          <span>Processing your file...</span>
        </div>
      )}

      {transcript && (
        <div className="transcript-container">
          <div className="transcript-header">
            ✓ Transcription Complete
          </div>
          <div className="transcript-content">
            {transcript}
          </div>
          <div className="transcript-actions">
            <button className="btn btn-primary" onClick={copyToClipboard}>
              📋 Copy to Clipboard
            </button>
            <button className="btn btn-primary" onClick={downloadTranscript}>
              ⬇️ Download as TXT
            </button>
            <button 
              className="btn btn-primary" 
              onClick={generateAISummary}
              disabled={summaryLoading}
            >
              {summaryLoading ? (
                <>
                  <div className="spinner"></div>
                  Generating...
                </>
              ) : (
                <>
                  🤖 Generate AI Summary
                </>
              )}
            </button>
          </div>

          {summary && (
            <div className="summary-container">
              <div className="summary-header">
                🎯 Meeting Summary
              </div>
              <div className="summary-content">
                {summary}
              </div>
              <div className="summary-actions">
                <button className="btn btn-primary" onClick={() => navigator.clipboard.writeText(summary)}>
                  📋 Copy Summary
                </button>
                <button className="btn btn-primary" onClick={downloadSummary}>
                  ⬇️ Download Summary
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
