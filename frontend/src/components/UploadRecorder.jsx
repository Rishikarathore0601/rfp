import axios from 'axios';

export default function UploadRecorder() {
  const uploadFile = async (e) => {
    const formData = new FormData();
    formData.append('file', e.target.files[0]);
    await axios.post('http://localhost:5000/api/meeting/upload', formData);
    alert('File uploaded for transcription');
  };

  return (
    <div>
      <h3>Upload Recording</h3>
      <input type="file" accept="audio/*,video/*" onChange={uploadFile} />
    </div>
  );
}
