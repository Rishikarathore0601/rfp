import { useState } from 'react';
import ModeSelector from './components/ModeSelector';
import LiveRecorder from './components/LiveRecorder';
import UploadRecorder from './components/UploadRecorder';
import BotRecorder from './components/BotRecorder';

export default function App() {
  const [mode, setMode] = useState(null);

  return (
    <div style={{ padding: 20 }}>
      <h1>AI Meeting Note Taker</h1>
      <ModeSelector setMode={setMode} />

      {mode === 'live' && <LiveRecorder />}
      {mode === 'upload' && <UploadRecorder />}
      {mode === 'bot' && <BotRecorder />}
    </div>
  );
}
