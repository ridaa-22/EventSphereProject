require('dotenv').config();
var mongoose = require('mongoose');
var bcrypt = require('bcryptjs');
var User = require('../models/User');

var run = async function () {
    var email = process.env.ADMIN_EMAIL;
    var password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
        throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first');
    }

    await mongoose.connect(process.env.MONGO_URI);

    var exists = await User.findOne({ email: email.trim().toLowerCase() });
    if (exists) {
        console.log('Admin already exists');
    } else {
        var hashed = await bcrypt.hash(password, 10);
        await User.create({ name: 'Admin', email: email.trim().toLowerCase(), password: hashed, role: 'Admin' });
        console.log('Admin created');
    }

    await mongoose.disconnect();
};

run().catch(function (err) {
    console.error(err.message);
    process.exit(1);
});