var Booth = require('../models/Booth');
var BoothRequest = require('../models/BoothRequest');
var sendEmail = require('./sendEmail');

var OFFER_HOURS = 48;

function notifyOffer(request) {
    var to = request.exhibitor && request.exhibitor.email;
    if (!to) return;
    var boothNo = request.booth.boothNumber;
    sendEmail({
        email: to,
        subject: 'EventSphere: A booth is available for you',
        message: 'Booth ' + boothNo + ' is now available. Log in and accept it within ' + OFFER_HOURS + ' hours.',
        html: '<p>Booth <b>' + boothNo + '</b> is now available for ' + request.companyName + '.</p>' +
            '<p>Log in and accept it within ' + OFFER_HOURS + ' hours.</p>'
    }).catch(function (err) {
        console.error('Offer email failed: ' + err.message);
    });
}

// Booth khali ho to pehle waitlisted exhibitor ko offer do
async function promoteNext(boothId) {
    var booth = await Booth.findById(boothId).select('status');
    if (!booth || booth.status !== 'Available') return null;

    var hasOffer = await BoothRequest.exists({ booth: booth._id, status: 'offered' });
    if (hasOffer) return null;

    var next = await BoothRequest.findOne({ booth: booth._id, status: 'waitlisted' }).sort({ createdAt: 1 });
    if (!next) return null;

    next.status = 'offered';
    next.offerExpiresAt = new Date(Date.now() + OFFER_HOURS * 60 * 60 * 1000);
    await next.save();

    await next.populate([
        { path: 'exhibitor', select: 'name email' },
        { path: 'booth', select: 'boothNumber floor' }
    ]);
    notifyOffer(next);
    return next;
}

// Muddat khatam offers ko expire karo aur agle ko offer do
async function expireOffers() {
    var due = await BoothRequest.find({ status: 'offered', offerExpiresAt: { $lt: new Date() } });
    for (var i = 0; i < due.length; i++) {
        due[i].status = 'expired';
        due[i].isActive = false;
        await due[i].save();
        await promoteNext(due[i].booth);
    }
    return due.length;
}

module.exports = { promoteNext: promoteNext, expireOffers: expireOffers, OFFER_HOURS: OFFER_HOURS };