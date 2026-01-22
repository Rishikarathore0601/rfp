import { useState } from 'react';

export default function BotRecorder() {
  const [meetingLink, setMeetingLink] = useState('');
  const [status, setStatus] = useState('idle');

  const handleJoin = () => {
    if (!meetingLink.trim()) {
      alert('Please paste a meeting link');
      return;
    }
    setStatus('joining');
    // Simulate joining
    setTimeout(() => {
      setStatus('recording');
    }, 2000);
  };

  const handleStop = () => {
    setStatus('completed');
  };

  return (
    <div>
      <div className="alert alert-warning">
        ℹ️ This feature is in Beta. It requires the meeting host to approve bot participation.
      </div>

      {status === 'idle' && (
        <>
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              Meeting Link
            </label>
            <input
              type="text"
              placeholder="Paste your Zoom, Google Meet, or Teams link here..."
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              style={{
                width: '100%',
                padding: '0.875rem',
                border: '2px solid var(--border-color)',
                borderRadius: '10px',
                fontSize: '1rem',
                transition: 'border-color 0.3s'
              }}
              onFocus={(e) => e.target.style.borderColor = 'var(--primary-color)'}
              onBlur={(e) => e.target.style.borderColor = 'var(--border-color)'}
            />
          </div>

          <div style={{ marginBottom: '1.5rem', padding: '1.5rem', background: 'var(--light-bg)', borderRadius: '12px' }}>
            <h4 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>Features:</h4>
            <ul style={{ listStyle: 'none', color: 'var(--text-secondary)', lineHeight: '1.8' }}>
              <li>✓ Automatic meeting join</li>
              <li>✓ Background recording without interference</li>
              <li>✓ Real-time transcription</li>
              <li>✓ Speaker identification</li>
              <li>✓ Auto-generated meeting summary</li>
            </ul>
          </div>

          <div className="recording-controls">
            <button 
              className="btn btn-success btn-lg" 
              onClick={handleJoin}
              disabled={!meetingLink.trim()}
            >
              <span className="btn-icon">🤖</span>
              Join & Record
            </button>
          </div>
        </>
      )}

      {status === 'joining' && (
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <div className="spinner" style={{ margin: '0 auto', marginBottom: '1rem' }}></div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
            Joining meeting... Please approve bot access in the meeting window.
          </p>
        </div>
      )}

      {status === 'recording' && (
        <>
          <div className="alert alert-success">
            ✓ Bot is now recording your meeting. You can close this window.
          </div>
          <div className="recording-controls">
            <div className="recording-status">
              <span className="recording-indicator"></span>
              Recording active
            </div>
            <button className="btn btn-danger btn-lg" onClick={handleStop}>
              <span className="btn-icon">⏹️</span>
              Stop Recording
            </button>
          </div>
        </>
      )}

      {status === 'completed' && (
        <div className="transcript-container">
          <div className="transcript-header">
            ✓ Recording Completed
          </div>
          <div style={{ padding: '1.5rem', background: 'white', borderRadius: '8px' }}>
            <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
              Your meeting has been recorded and transcribed successfully.
            </p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <button className="btn btn-primary">
                📊 View Meeting Summary
              </button>
              <button className="btn btn-primary">
                👥 Speaker Identification
              </button>
              <button className="btn btn-primary">
                📝 Full Transcript
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
