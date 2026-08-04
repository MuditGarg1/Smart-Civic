const cron = require('node-cron');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const User = require('../models/User');

const createNotification = async (recipientId, type, title, message, complaintId) => {
  try {
    await Notification.create({ recipient: recipientId, type, title, message, complaint: complaintId });
  } catch (e) {
    console.error('Notification error:', e.message);
  }
};

const runEscalationCheck = async () => {
  const now = new Date();
  console.log(`🔍 Running escalation check at ${now.toISOString()}`);

  try {
    // Level 1: 3 days → notify dept admin
    const threeDaysAgo = new Date(now - 3 * 24 * 60 * 60 * 1000);
    const level1 = await Complaint.find({
      status: { $in: ['pending', 'assigned_dept'] },
      escalationLevel: 0,
      createdAt: { $lte: threeDaysAgo },
    }).populate('department');

    for (const complaint of level1) {
      await Complaint.findByIdAndUpdate(complaint._id, {
        escalationLevel: 1,
        isEscalated: true,
        escalatedAt: now,
      });
      const deptAdmins = await User.find({ role: 'dept_admin', department: complaint.department?._id, isActive: true });
      for (const admin of deptAdmins) {
        await createNotification(admin._id, 'complaint_escalated',
          '⚠️ Complaint Escalated (3 Days)',
          `Complaint ${complaint.complaintId} has been pending for 3+ days.`,
          complaint._id
        );
      }
      console.log(`  → Escalated (L1): ${complaint.complaintId}`);
    }

    // Level 2: 7 days → notify super admin
    const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const level2 = await Complaint.find({
      status: { $in: ['pending', 'assigned_dept', 'assigned_officer', 'inspection'] },
      escalationLevel: 1,
      createdAt: { $lte: sevenDaysAgo },
    });

    for (const complaint of level2) {
      await Complaint.findByIdAndUpdate(complaint._id, {
        escalationLevel: 2,
        priority: 'high',
        status: 'escalated',
      });
      const superAdmins = await User.find({ role: 'super_admin', isActive: true });
      for (const sa of superAdmins) {
        await createNotification(sa._id, 'complaint_escalated',
          '🚨 Complaint Escalated (7 Days) — Super Admin',
          `Complaint ${complaint.complaintId} requires immediate attention.`,
          complaint._id
        );
      }
      console.log(`  → Escalated (L2): ${complaint.complaintId}`);
    }

    // Level 3: 15 days → critical flag
    const fifteenDaysAgo = new Date(now - 15 * 24 * 60 * 60 * 1000);
    const level3 = await Complaint.find({
      escalationLevel: 2,
      status: 'escalated',
      createdAt: { $lte: fifteenDaysAgo },
    });

    for (const complaint of level3) {
      await Complaint.findByIdAndUpdate(complaint._id, {
        escalationLevel: 3,
        priority: 'critical',
      });
      console.log(`  → Critical flag (L3): ${complaint.complaintId}`);
    }

    console.log(`✅ Escalation check done. L1: ${level1.length}, L2: ${level2.length}, L3: ${level3.length}`);
  } catch (err) {
    console.error('Escalation service error:', err.message);
  }
};

const startEscalationService = () => {
  // Run every 2 hours
  cron.schedule('0 */2 * * *', runEscalationCheck);
  console.log('⏰ Escalation service started (runs every 2 hours)');
};

module.exports = { startEscalationService, runEscalationCheck };
