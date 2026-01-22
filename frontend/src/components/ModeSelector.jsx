import { useState } from 'react';

export default function ModeSelector({ setMode }) {
  const [hoveredMode, setHoveredMode] = useState(null);

  const modes = [
    {
      id: 'live',
      icon: '🎙️',
      title: 'Live Recording',
      description: 'Record a meeting in real-time with microphone and system audio',
      features: ['Mic + System Audio', 'Real-time capture', 'Instant transcription']
    },
    {
      id: 'upload',
      icon: '📤',
      title: 'Upload Recording',
      description: 'Upload an existing audio or video file for transcription',
      features: ['Any audio format', 'Batch processing', 'Fast transcription']
    },
    {
      id: 'bot',
      icon: '🤖',
      title: 'Auto Join (Beta)',
      description: 'Automatically join meetings and record with full transcription',
      features: ['Auto-detect', 'Background recording', 'Smart notes']
    }
  ];

  return (
    <div className="mode-selector">
      <div className="mode-grid">
        {modes.map((mode) => (
          <div
            key={mode.id}
            className={`mode-card ${hoveredMode === mode.id ? 'active' : ''}`}
            onMouseEnter={() => setHoveredMode(mode.id)}
            onMouseLeave={() => setHoveredMode(null)}
            onClick={() => setMode(mode.id)}
          >
            <span className="mode-icon">{mode.icon}</span>
            <h3>{mode.title}</h3>
            <p>{mode.description}</p>
            <div style={{ marginTop: '1rem', fontSize: '0.85rem', opacity: 0.7 }}>
              {mode.features.map((feature, idx) => (
                <div key={idx}>✓ {feature}</div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
