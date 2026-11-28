require('dotenv').config();
var mongoose = require('mongoose');

var run = async function () {
    await mongoose.connect(process.env.MONGO_URI);
    try {
        await mongoose.connection.collection('passes').dropIndex('user_1');
        console.log('Old user_1 index dropped');
    } catch (err) {
        console.log('user_1 index nahi mila, koi masla nahi');
    }
    await mongoose.disconnect();
};

run().catch(function (err) {
    console.error(err.message);
    process.exit(1);
});