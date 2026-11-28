require('dotenv').config();
var mongoose = require('mongoose');
var User = require('../models/User');
var Booth = require('../models/Booth');
var BoothRequest = require('../models/BoothRequest');
var Pass = require('../models/pass');

var run = async function () {
    await mongoose.connect(process.env.MONGO_URI);

    var users = await User.find({}).select('name email role createdAt');
    var booths = await Booth.find({}).select('boothNumber status exhibitorName');
    var requests = await BoothRequest.find({}).populate('booth', 'boothNumber').populate('exhibitor', 'email');
    var passes = await Pass.find({}).select('passId email');

    console.log('\nUSERS (' + users.length + ')');
    console.table(users.map(function (u) { return { name: u.name, email: u.email, role: u.role }; }));

    console.log('\nBOOTHS (' + booths.length + ')');
    console.table(booths.map(function (b) { return { booth: b.boothNumber, status: b.status, company: b.exhibitorName }; }));

    console.log('\nBOOTH REQUESTS (' + requests.length + ')');
    console.table(requests.map(function (r) {
        return { booth: r.booth ? r.booth.boothNumber : '-', exhibitor: r.exhibitor ? r.exhibitor.email : '-', status: r.status };
    }));

    console.log('\nPASSES (' + passes.length + ')');
    console.table(passes.map(function (p) { return { passId: p.passId, email: p.email }; }));

    await mongoose.disconnect();
};

run().catch(function (err) {
    console.error(err.message);
    process.exit(1);
});