const express = require('express');
const cors = require('cors');
const meetingRoutes = require('./routes/meeting.routes');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/meeting', meetingRoutes);

app.listen(5000, () => {
  console.log('Backend running on http://localhost:5000');
});
