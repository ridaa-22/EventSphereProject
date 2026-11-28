require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');
const waitlist = require('./utils/waitlist');

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI)
  .then(function () {
    console.log('Database Connected');
    app.listen(PORT, function () {
      console.log('Server running on port ' + PORT);
      setInterval(function () {
        waitlist.expireOffers().catch(function (err) {
          console.error('expireOffers failed:', err.message);
        });
      }, 60 * 1000);
    });
  })
  .catch(function (err) {
    console.error('Database Connection Error:', err.message);
  });