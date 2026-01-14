const fs = require('fs');
const { exec } = require('child_process');
const path = require('path');

exports.runWhisper = (audioPath) => {
  return new Promise((resolve, reject) => {
    const outputDir = path.join(__dirname, '../output');

    // Add ffmpeg to PATH
    process.env.PATH += ';' + process.env.USERPROFILE + '\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-8.0.1-full_build\\bin';

    const command = `"C:\\Users\\dell\\AppData\\Local\\Programs\\Python\\Python311\\python.exe" -m whisper "${audioPath}" --model base --output_format txt --output_dir "${outputDir}"`;

    console.log('🎙️ Running Whisper:', command);

    exec(command, (error, stdout, stderr) => {
      console.log('📄 Whisper stdout:', stdout);
      console.log('⚠️ Whisper stderr:', stderr);

      if (error) {
        return reject('Whisper execution failed');
      }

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
      const transcript = fs.readFileSync(transcriptPath, 'utf8');

      resolve(transcript);
    });
  });
};
