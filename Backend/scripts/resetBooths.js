require('dotenv').config();
var mongoose = require('mongoose');
var Booth = require('../models/Booth');
var BoothRequest = require('../models/BoothRequest');

var run = async function () {
    await mongoose.connect(process.env.MONGO_URI);

    await BoothRequest.deleteMany({});
    await Booth.collection.drop().catch(function () {});
    await Booth.syncIndexes();

    console.log('Booths and requests cleared. Indexes synced.');
    await mongoose.disconnect();
};

run().catch(function (err) {
    console.error(err.message);
    process.exit(1);
});