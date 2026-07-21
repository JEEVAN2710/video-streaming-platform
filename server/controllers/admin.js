const User = require('../models/User');
const { logError } = require('../utils/logger');

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    logError(error, 'Admin getUsers Controller');
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};


