var jwt = require('jsonwebtoken');
var User = require('../models/User');

var protect = async function (req, res, next) {
    var header = req.headers.authorization;

    if (!header || header.indexOf('Bearer ') !== 0) {
        return res.status(401).json({ success: false, message: 'Not authorized, no token' });
    }

    var decoded;
    try {
        decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    } catch (error) {
        return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
    }

    try {
        var user = await User.findById(decoded.id).select('-password');
        if (!user) {
            return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
        }
        if (user.role === 'Exhibitor' && user.approvalStatus !== 'approved') {
            return res.status(403).json({ success: false, message: 'Your exhibitor account is not approved' });
        }
        req.user = user;
        next();
    } catch (error) {
        res.status(500).json({ success: false, message: 'Authentication failed' });
    }
};

var authorize = function () {
    var roles = Array.prototype.slice.call(arguments);
    return function (req, res, next) {
        if (req.user && roles.indexOf(req.user.role) !== -1) {
            return next();
        }
        res.status(403).json({ success: false, message: 'Not authorized for this action' });
    };
};

var admin = authorize('Admin');

module.exports = { protect: protect, authorize: authorize, admin: admin };