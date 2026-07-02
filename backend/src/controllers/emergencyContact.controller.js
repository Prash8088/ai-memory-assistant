// backend/src/controllers/emergencyContact.controller.js
const EmergencyContact = require('../models/EmergencyContact.model');
const Notification = require('../models/Notification.model');
const User = require('../models/User.model');
const nodemailer = require('nodemailer');

exports.createContact = async (req, res) => {
  try {
    const { name, relationship, phoneNumber, alternateNumber, email, isPrimary } = req.body;
    
    // If this is primary, unset other primary contacts
    if (isPrimary) {
      await EmergencyContact.updateMany(
        { userId: req.userId },
        { isPrimary: false }
      );
    }

    const contact = new EmergencyContact({
      userId: req.userId,
      name,
      relationship,
      phoneNumber,
      alternateNumber,
      email,
      isPrimary: isPrimary || false
    });

    await contact.save();

    res.status(201).json({
      message: 'Emergency contact added successfully',
      contact
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getContacts = async (req, res) => {
  try {
    const contacts = await EmergencyContact.find({ userId: req.userId });
    res.json(contacts);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getContactById = async (req, res) => {
  try {
    const { id } = req.params;
    const contact = await EmergencyContact.findOne({
      _id: id,
      userId: req.userId
    });

    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    res.json(contact);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.updateContact = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    // If setting as primary, unset other primary contacts
    if (updates.isPrimary) {
      await EmergencyContact.updateMany(
        { userId: req.userId, _id: { $ne: id } },
        { isPrimary: false }
      );
    }

    const contact = await EmergencyContact.findOneAndUpdate(
      { _id: id, userId: req.userId },
      updates,
      { new: true, runValidators: true }
    );

    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    res.json({
      message: 'Contact updated successfully',
      contact
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.deleteContact = async (req, res) => {
  try {
    const { id } = req.params;
    
    const contact = await EmergencyContact.findOneAndDelete({
      _id: id,
      userId: req.userId
    });

    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    res.json({ message: 'Contact deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.sendEmergencyAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;
    
    const contact = await EmergencyContact.findOne({
      _id: id,
      userId: req.userId
    });

    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    const user = await User.findById(req.userId);
    const alertMessage = message || `EMERGENCY ALERT from ${user.fullName}. Please call immediately.`;

    // Create notification
    await Notification.create({
      userId: req.userId,
      type: 'emergency',
      title: 'Emergency Alert Sent',
      message: `Emergency alert sent to ${contact.name}`,
      actionUrl: '/emergency-contacts'
    });

    // Send email alert if contact has email
    if (contact.email) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });

      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: contact.email,
        subject: `EMERGENCY ALERT from ${user.fullName}`,
        html: `
          <h1>🚨 Emergency Alert</h1>
          <p><strong>${user.fullName}</strong> has sent an emergency alert.</p>
          <p>Message: ${alertMessage}</p>
          <p>Please contact immediately.</p>
          <p>Phone: ${user.phoneNumber}</p>
        `
      });
    }

    res.json({
      message: 'Emergency alert sent successfully',
      contact
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};