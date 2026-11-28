require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');

const app = express();

app.set('trust proxy', 1);

let connecting = null;
async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!connecting) {
    connecting = mongoose.connect(process.env.MONGO_URI).catch(function (err) {
      connecting = null;
      throw err;
    });
  }
  await connecting;
}

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '3mb' }));

app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes' }
  })
);

app.use('/api', async function (req, res, next) {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ success: false, message: 'Database connection failed' });
  }
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/passes', require('./routes/passRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/booths', require('./routes/boothRoutes'));
app.use('/api/expos', require('./routes/expoRoutes'));
app.use('/api/attendee', require('./routes/attendeeRoutes'));
app.use('/api/profile', require('./routes/profileRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));
app.use('/api/contact', require('./routes/contactRoutes'));

app.use(function (req, res) {
  res.status(404).json({ success: false, message: 'Route not found' });
});

module.exports = app;