require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const connectDB = require('./db');

const authRoutes = require('./routes/auth');
const complaintRoutes = require('./routes/complaints');
const alertRoutes = require('./routes/alerts');
const visitorRoutes = require('./routes/visitors');
const laundryRoutes = require('./routes/laundry');
const mealRoutes = require('./routes/meals');
const assistantRoutes = require('./routes/assistant');
const userRoutes = require('./routes/users');
const configRoutes = require('./routes/config');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.set('io', io); // routes access it via req.app.get('io')

app.use(cors());
app.use(express.json());

// Serve the built React app for one-command demos (run `npm run build` in
// frontend-react first). During development, run the Vite dev server
// separately (npm run dev in frontend-react) which proxies /api and
// /socket.io to this backend -- see frontend-react/vite.config.js.
app.use(express.static(path.join(__dirname, '..', '..', 'frontend-react', 'dist')));

app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/visitors', visitorRoutes);
app.use('/api/laundry', laundryRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/users', userRoutes);
app.use('/api/config', configRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// SPA fallback: any non-API GET request returns the React app's index.html
// so client-side routes (e.g. /warden, /student) work on a hard refresh,
// not just when navigated to from within the app.
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, '..', '..', 'frontend-react', 'dist', 'index.html'));
});

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);
  socket.on('disconnect', () => console.log('Socket disconnected:', socket.id));
});

const PORT = process.env.PORT || 5000;

// Connect to MongoDB first, THEN start listening -- if the DB connection
// fails (wrong URI, Atlas IP not whitelisted, etc.) we want a clear crash
// with a clear error, not a server that "starts" but errors on every request.
connectDB()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`Smart Hostel backend (MongoDB) running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    console.error('Check MONGODB_URI in your .env file.');
    process.exit(1);
  });
