const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { logError } = require('../utils/logger');

exports.register = async (req, res) => {
  try {
    const { username, email, password, role } = req.body;
    
    // Validate length for username and password
    if (username && username.length > 15) {
      return res.status(400).json({ error: 'Username must be 15 characters or less' });
    }
    if (password && password.length > 15) {
      return res.status(400).json({ error: 'Password must be 15 characters or less' });
    }

    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) return res.status(400).json({ error: 'User already exists' });

    // Validate role
    const assignedRole = ['user', 'streamer', 'admin'].includes(role) ? role : 'user';

    const user = new User({ username, email, password, role: assignedRole });
    await user.save();

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ user: { id: user._id, username, avatar: user.avatar, role: user.role }, token });
  } catch (error) {
    console.error(error);
    logError(error, 'Register Auth Controller');
    res.status(500).json({ error: 'Registration failed', details: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ user: { id: user._id, username: user.username, avatar: user.avatar, role: user.role }, token });
  } catch (error) {
    logError(error, 'Login Auth Controller');
    res.status(500).json({ error: 'Login failed' });
  }
};

exports.updatePassword = async (req, res) => {
  try {
    const { newPassword } = req.body;
    
    if (!newPassword || newPassword.length > 15) {
      return res.status(400).json({ error: 'Invalid password. Must be 15 chars or less.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    logError(error, 'Auth updatePassword Controller');
    res.status(500).json({ error: 'Failed to update password' });
  }
};

exports.me = async (req, res) => {
  res.json({ user: { id: req.user._id, username: req.user.username, avatar: req.user.avatar, role: req.user.role } });
};
