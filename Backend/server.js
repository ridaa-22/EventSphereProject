// backend/server.js
const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');


// Load environment variables
dotenv.config();

// Connect to Database
connectDB();

const app = express();
app.set('trust proxy', 1);

// Middleware
app.use(express.json({ limit: '1mb' }));
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));

// Rate Limiter (To prevent server crash / handle load testing safely)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiter to all API routes
app.use('/api/', limiter);

// Test Route
app.get('/', (req, res) => {
  res.send('EventSphere API is running securely...');
});
// profile
app.use('/api/profile', require('./routes/profileRoutes'));

const PORT = process.env.PORT || 5000;

// Routes Registration
const passRoutes = require('./routes/passRoutes');
app.use('/api/passes', passRoutes);

app.use('/api/admin', require('./routes/adminRoutes'));

const boothRoutes = require('./routes/boothRoutes');
app.use('/api/booths', boothRoutes);

const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

app.use('/api/expos', require('./routes/expoRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/attendee', require('./routes/attendeeRoutes'));
app.use('/api/contact', require('./routes/contactRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));
app.use(express.json({ limit: '3mb' }));
app.listen(PORT, () => {
  console.log(`Server running securely on port ${PORT}`);
    var waitlist = require('./utils/waitlist');
  setInterval(function () {
    waitlist.expireOffers().catch(function (err) {
      console.error('expireOffers failed:', err.message);
    });
  }, 60 * 1000);
});