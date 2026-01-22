const fs = require('fs');
const { exec } = require('child_process');
const path = require('path');
const os = require('os');

exports.runWhisper = (audioPath) => {
  return new Promise((resolve, reject) => {
    const outputDir = path.join(__dirname, '../output');
    const startTime = Date.now();

    // Detect OS and set Python command accordingly
    const isWindows = os.platform() === 'win32';
    let pythonCmd = 'python3'; // Default for Linux/Render
    
    if (isWindows) {
      pythonCmd = `"C:\\Users\\dell\\AppData\\Local\\Programs\\Python\\Python311\\python.exe"`;
      // Add ffmpeg to PATH on Windows
      process.env.PATH += ';' + process.env.USERPROFILE + '\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-8.0.1-full_build\\bin';
    }

    // ⚡ Use 'base' model for balanced performance
    const command = `${pythonCmd} -m whisper "${audioPath}" --model base --output_format txt --output_dir "${outputDir}" --device cpu --verbose false`;

    console.log('🎙️ Starting Whisper transcription...');

    exec(command, { maxBuffer: 10 * 1024 * 1024 }, (error, stdout, stderr) => {
      const duration = ((Date.now() - startTime) / 1000).toFixed(1);
      
      if (error) {
        console.error(`❌ Whisper failed after ${duration}s:`, error.message);
        return reject('Whisper execution failed: ' + error.message);
      }

      console.log(`📄 Whisper completed in ${duration}s`);

      // ✅ Get latest .txt file
      const files = fs.readdirSync(outputDir).filter(f => f.endsWith('.txt'));

      if (!files.length) {
        return reject('No transcript file generated');
      }

      const latestFile = files
        .map(f => ({
          name: f,
          time: fs.statSync(path.join(outputDir, f)).mtime.getTime()
        }))
        .sort((a, b) => b.time - a.time)[0];

      const transcriptPath = path.join(outputDir, latestFile.name);
      const transcript = fs.readFileSync(transcriptPath, 'utf8').trim();

      console.log(`✅ Transcript ready (${transcript.length} chars) - Total time: ${duration}s`);
      resolve(transcript);
    });
  });
};
