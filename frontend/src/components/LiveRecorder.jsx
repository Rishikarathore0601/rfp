import { useRef, useState } from 'react';
import axios from 'axios';

export default function LiveRecorder() {
  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const micStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState('');

  const startRecording = async () => {
    try {
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true });

      micStreamRef.current = micStream;
      screenStreamRef.current = screenStream;

      const combinedStream = new MediaStream([...micStream.getAudioTracks(), ...screenStream.getAudioTracks()]);

      mediaRecorder.current = new MediaRecorder(combinedStream);
      mediaRecorder.current.start();
      setRecording(true);

      audioChunks.current = []; // reset chunks at start

      mediaRecorder.current.ondataavailable = e => {
        audioChunks.current.push(e.data);
      };

      mediaRecorder.current.onstop = async () => {
        const blob = new Blob(audioChunks.current, { type: 'audio/webm' });
        const formData = new FormData();
        formData.append('audio', blob, 'live.webm'); // <-- must match backend

        try {
          const res = await axios.post(
            'http://localhost:5000/api/meeting/upload',
            formData,
            { headers: { 'Content-Type': 'multipart/form-data' } }
          );

          setTranscript(res.data.transcription); // backend returns 'transcription'
        } catch (err) {
          console.error('Upload error:', err);
          alert('Failed to upload audio or transcribe.');
        }

        audioChunks.current = [];
      };
    } catch (err) {
      console.error('Audio access error:', err);
      alert('Could not access microphone and system audio.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current) {
      mediaRecorder.current.stop();
      setRecording(false);
    }

    // Stop all tracks
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(track => track.stop());
    }
  };

  return (
    <div>
      <h3>Live Recording</h3>
      {!recording
        ? <button onClick={startRecording}>Start</button>
        : <button onClick={stopRecording}>Stop</button>}

      {transcript && (
        <>
          <h4>Transcript</h4>
          <pre>{transcript}</pre>
        </>
      )}
    </div>
  );
}
