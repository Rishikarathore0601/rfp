import { useState } from 'react';
import ModeSelector from './components/ModeSelector';
import LiveRecorder from './components/LiveRecorder';
import UploadRecorder from './components/UploadRecorder';
import BotRecorder from './components/BotRecorder';
import './App.css';

export default function App() {
  const [mode, setMode] = useState(null);

  const handleBack = () => {
    setMode(null);
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>
          <span className="app-icon">🎯</span>
          AI Meeting Note Taker
        </h1>
        <p>Intelligent meeting transcription and note generation</p>
      </header>

      <main className="app-content">
        {!mode ? (
          <ModeSelector setMode={setMode} />
        ) : (
          <div className="recorder-container">
            <div className="recorder-header">
              <button className="back-button" onClick={handleBack}>
                ← Back
              </button>
              <h2>
                {mode === 'live' && '🎙️ Live Recording'}
                {mode === 'upload' && '📤 Upload Recording'}
                {mode === 'bot' && '🤖 Auto Join Meeting'}
              </h2>
            </div>

            {mode === 'live' && <LiveRecorder />}
            {mode === 'upload' && <UploadRecorder />}
            {mode === 'bot' && <BotRecorder />}
          </div>
        )}
      </main>
    </div>
  );
}
