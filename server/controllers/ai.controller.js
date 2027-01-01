const { findSimilarComplaints, predictCategoryAndSubCategory } = require('../services/ai.service');
const { askCivicAssistant } = require('../services/rag.service');
const Complaint = require('../models/Complaint');

// @desc  Check for similar complaints to avoid duplicates
// @route POST /api/ai/check-duplicates
const checkDuplicates = async (req, res, next) => {
  try {
    const { title, description } = req.body;
    if (!title || !description) {
      return res.status(400).json({ success: false, message: 'Title and description are required' });
    }

    // You can adjust the threshold as per requirement (0.85 in this case)
    const similar = await findSimilarComplaints(title, description, 0.85);

    res.json({
      success: true,
      hasDuplicates: similar.length > 0,
      similarComplaints: similar
    });
  } catch (err) {
    next(err);
  }
};

// @desc  Auto-fill Category based on Title and Description
// @route POST /api/ai/autofill
const autoFillCategory = async (req, res, next) => {
  try {
    const { title, description } = req.body;
    if (!title || !description) {
      return res.status(400).json({ success: false, message: 'Title and description are required' });
    }

    const { category, subCategory } = await predictCategoryAndSubCategory(title, description);

    res.json({
      success: true,
      category,
      subCategory
    });
  } catch (err) {
    next(err);
  }
};

// @desc  Chat with Civic Assistant (RAG)
// @route POST /api/ai/chat
const chatWithAssistant = async (req, res, next) => {
  try {
    const { message, history } = req.body;
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    const { answer, citations, provider } = await askCivicAssistant(message.trim(), {
      user: req.user,
      history: Array.isArray(history) ? history : []
    });

    res.json({
      success: true,
      reply: answer,
      citations,
      provider
    });
  } catch (err) {
    next(err);
  }
};

// @desc  Generate AI-powered insights from complaint data (works offline)
// @route GET /api/ai/insights
const getInsights = async (req, res, next) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Aggregate complaint data for analysis
    const [categoryStats, statusStats, recentCount, escalatedCount, avgSupportCount] = await Promise.all([
      Complaint.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 }, avgSupport: { $avg: '$supportCount' } } },
        { $sort: { count: -1 } }
      ]),
      Complaint.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Complaint.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Complaint.countDocuments({ isEscalated: true }),
      Complaint.aggregate([{ $group: { _id: null, avg: { $avg: '$supportCount' } } }])
    ]);

    const total = categoryStats.reduce((acc, c) => acc + c.count, 0);
    const topCategory = categoryStats[0];
    const topCategoryPct = total > 0 ? Math.round((topCategory?.count / total) * 100) : 0;

    const resolvedStat = statusStats.find(s => ['resolved', 'verified'].includes(s._id));
    const resolvedCount = resolvedStat?.count || 0;
    const resolutionRate = total > 0 ? Math.round((resolvedCount / total) * 100) : 0;

    const pendingStat = statusStats.find(s => s._id === 'pending');
    const pendingCount = pendingStat?.count || 0;

    // Generate rule-based insights (no API needed)
    const insights = [];

    if (topCategory) {
      const severity = topCategoryPct > 40 ? 'Critical' : topCategoryPct > 25 ? 'High' : 'Moderate';
      insights.push({
        type: 'trend',
        severity,
        title: `${topCategory._id} Issues Dominate`,
        description: `${topCategory._id} complaints account for ${topCategoryPct}% of all reports (${topCategory.count} tickets). This is the #1 civic issue requiring immediate resource allocation.`,
        action: `Assign additional field officers to ${topCategory._id} department. Consider proactive infrastructure inspection drives.`,
        metric: `${topCategoryPct}% of total`,
        icon: 'TrendingUp'
      });
    }

    if (escalatedCount > 0) {
      const escalationRate = Math.round((escalatedCount / total) * 100);
      insights.push({
        type: 'alert',
        severity: escalationRate > 10 ? 'Critical' : 'High',
        title: 'Escalation Rate Needs Attention',
        description: `${escalatedCount} complaints have been escalated (${escalationRate}% escalation rate). This suggests SLA breaches and officer inaction on assigned tickets.`,
        action: 'Review officer workloads. Enable auto-reassignment for overdue tickets. Schedule department review meeting.',
        metric: `${escalatedCount} escalated`,
        icon: 'AlertTriangle'
      });
    }

    if (recentCount > 0) {
      const dailyAvg = Math.round(recentCount / 30);
      insights.push({
        type: 'info',
        severity: 'Low',
        title: 'Monthly Activity Summary',
        description: `${recentCount} new complaints were filed in the last 30 days, averaging ${dailyAvg} reports per day. Peak civic engagement detected.`,
        action: dailyAvg > 10 ? 'Consider scaling officer fleet to handle increased complaint volume.' : 'Maintain current resource allocation.',
        metric: `${dailyAvg}/day avg`,
        icon: 'Activity'
      });
    }

    if (resolutionRate < 60) {
      insights.push({
        type: 'alert',
        severity: 'High',
        title: 'Low Resolution Rate Detected',
        description: `Only ${resolutionRate}% of complaints have been resolved. ${pendingCount} tickets remain in pending/unresolved states.`,
        action: 'Identify bottlenecks in department pipelines. Fast-track inspection scheduling for long-pending complaints.',
        metric: `${resolutionRate}% resolved`,
        icon: 'CheckCircle'
      });
    } else if (resolutionRate >= 80) {
      insights.push({
        type: 'success',
        severity: 'Low',
        title: 'Excellent Resolution Performance',
        description: `The system is operating at ${resolutionRate}% resolution rate. Strong governance with timely issue closure.`,
        action: 'Maintain current performance. Share best practices with lower-performing departments.',
        metric: `${resolutionRate}% resolved`,
        icon: 'Award'
      });
    }

    if (categoryStats.length >= 2) {
      const secondCategory = categoryStats[1];
      insights.push({
        type: 'info',
        severity: 'Low',
        title: 'AI Department Routing Performance',
        description: `Our AI engine has auto-classified complaints across ${categoryStats.length} categories. Top 2: ${topCategory?._id} (${topCategory?.count}) and ${secondCategory?._id} (${secondCategory?.count}).`,
        action: 'AI classification accuracy improves with more data. Review any mis-classified complaints and retrain if needed.',
        metric: `${categoryStats.length} categories`,
        icon: 'Brain'
      });
    }

    res.json({
      success: true,
      insights,
      meta: {
        totalComplaints: total,
        resolutionRate,
        escalatedCount,
        topCategory: topCategory?._id,
        generatedAt: new Date().toISOString(),
        source: 'offline_rule_engine'
      }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  checkDuplicates,
  autoFillCategory,
  chatWithAssistant,
  getInsights
};
