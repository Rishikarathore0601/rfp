export default function ModeSelector({ setMode }) {
  return (
    <div>
      <h2>Select Recording Mode</h2>
      <button onClick={() => setMode('live')}>🎙 Live Recording</button>
      <button onClick={() => setMode('upload')}>📤 Upload Recording</button>
      <button onClick={() => setMode('bot')}>🤖 Auto Join (Beta)</button>
    </div>
  );
}
