import { useRef, useState } from 'react';
import axios from 'axios';

export default function LiveRecorder() {
  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const micStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [error, setError] = useState('');
  const [duration, setDuration] = useState('00:00');
  const durationRef = useRef(0);
  const timerRef = useRef(null);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const startTimer = () => {
    durationRef.current = 0;
    timerRef.current = setInterval(() => {
      durationRef.current += 1;
      setDuration(formatTime(durationRef.current));
    }, 1000);
  };

  const stopTimer = () => {
    clearInterval(timerRef.current);
  };

  const startRecording = async () => {
    try {
      setError('');
      // Better audio constraints for headphones
      const micStream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false
        } 
      });
      
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ 
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        },
        video: true 
      });

      micStreamRef.current = micStream;
      screenStreamRef.current = screenStream;

      // Combine audio tracks with better quality
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const destination = audioContext.createMediaStreamDestination();
      
      const micSource = audioContext.createMediaStreamSource(micStream);
      const screenSource = audioContext.createMediaStreamSource(screenStream);
      
      micSource.connect(destination);
      screenSource.connect(destination);

      const combinedStream = destination.stream;

      mediaRecorder.current = new MediaRecorder(combinedStream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      mediaRecorder.current.start();
      setRecording(true);
      startTimer();

      audioChunks.current = [];

      mediaRecorder.current.ondataavailable = e => {
        audioChunks.current.push(e.data);
      };

      mediaRecorder.current.onstop = async () => {
        stopTimer();
        setLoading(true);
        const blob = new Blob(audioChunks.current, { type: 'audio/webm' });
        const formData = new FormData();
        formData.append('audio', blob, 'live.webm');

        try {
          // Step 1: Upload and get job ID
          const uploadRes = await axios.post(
            'https://rfp-jh7p.onrender.com/api/meeting/upload',
            formData,
            { 
              headers: { 'Content-Type': 'multipart/form-data' },
              timeout: 10000
            }
          );

          const jobId = uploadRes.data.jobId;
          console.log('📤 Upload successful. Job ID:', jobId);
          setError('⏳ Processing transcription...');

          // Step 2: Poll for transcript with adaptive intervals
          let completed = false;
          let attempts = 0;
          const maxAttempts = 600;
          let pollInterval = 300; // Start fast

          while (!completed && attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, pollInterval));
            attempts++;

            // Adaptive polling
            if (attempts > 100) pollInterval = 1000;
            if (attempts > 300) pollInterval = 2000;

            try {
              const statusRes = await axios.get(
                `https://rfp-jh7p.onrender.com/api/meeting/status/${jobId}`,
                { timeout: 5000 }
              );

              if (statusRes.data.status === 'completed') {
                setTranscript(statusRes.data.transcription);
                setSummary('');
                setError('');
                completed = true;
              } else if (statusRes.data.status === 'failed') {
                setError('❌ Transcription failed: ' + statusRes.data.error);
                completed = true;
              } else {
                const progressPercent = Math.min((attempts / maxAttempts) * 100, 95);
                setError(`⏳ Processing... ${Math.round(progressPercent)}%`);
              }
            } catch (err) {
              console.error('Status check error:', err);
            }
          }

          if (!completed) {
            setError('⚠️ Transcription timed out. Please try again.');
          }
        } catch (err) {
          console.error('Upload error:', err);
          if (err.code === 'ECONNABORTED') {
            setError('⚠️ Upload timeout. Please try again.');
          } else {
            setError('❌ Failed to upload audio or transcribe. Please try again.');
          }
        } finally {
          setLoading(false);
        }

        audioChunks.current = [];
      };
    } catch (err) {
      console.error('Audio access error:', err);
      setError('Could not access microphone and system audio. Please allow permissions and try again.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current) {
      mediaRecorder.current.stop();
      setRecording(false);
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(track => track.stop());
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

      <div className="recording-controls">
        {recording && (
          <div className="recording-status">
            <span className="recording-indicator"></span>
            Recording: {duration}
          </div>
        )}

        {!recording ? (
          <button className="btn btn-success btn-lg" onClick={startRecording}>
            <span className="btn-icon">▶️</span>
            Start Recording
          </button>
        ) : (
          <button className="btn btn-danger btn-lg" onClick={stopRecording}>
            <span className="btn-icon">⏹️</span>
            Stop Recording
          </button>
        )}
      </div>

      {loading && (
        <div className="loading" style={{ justifyContent: 'center', marginTop: '2rem' }}>
          <div className="spinner"></div>
          <span>Transcribing audio...</span>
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
