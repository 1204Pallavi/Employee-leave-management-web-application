const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Leave = require('../models/Leave');
const { protect, restrictTo } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// @route  POST /api/leaves
// @desc   Employee: Apply for leave
// @access Employee only
router.post(
  '/',
  restrictTo('employee'),
  [
    body('leaveType')
      .isIn(['sick', 'casual', 'annual', 'maternity', 'paternity', 'unpaid'])
      .withMessage('Invalid leave type'),
    body('startDate').isISO8601().withMessage('Valid start date required'),
    body('endDate').isISO8601().withMessage('Valid end date required'),
    body('reason')
      .trim()
      .isLength({ min: 10 })
      .withMessage('Reason must be at least 10 characters')
      .isLength({ max: 500 })
      .withMessage('Reason cannot exceed 500 characters'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { leaveType, startDate, endDate, reason } = req.body;
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
      return res.status(400).json({ success: false, message: 'End date must be on or after start date.' });
    }

    // Prevent past dates
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (start < today) {
      return res.status(400).json({ success: false, message: 'Start date cannot be in the past.' });
    }

    // Check for overlapping leave applications
    const overlap = await Leave.findOne({
      employee: req.user._id,
      status: { $ne: 'rejected' },
      $or: [
        { startDate: { $lte: end }, endDate: { $gte: start } },
      ],
    });

    if (overlap) {
      return res.status(400).json({
        success: false,
        message: 'You already have a leave application overlapping with these dates.',
      });
    }

    try {
      const leave = await Leave.create({
        employee: req.user._id,
        leaveType,
        startDate: start,
        endDate: end,
        reason,
      });

      await leave.populate('employee', 'name email department');

      res.status(201).json({ success: true, leave });
    } catch (error) {
      console.error('Apply leave error:', error);
      res.status(500).json({ success: false, message: 'Server error while applying for leave.' });
    }
  }
);

// @route  GET /api/leaves/my
// @desc   Employee: Get own leave applications
// @access Employee only
router.get('/my', restrictTo('employee'), async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const query = { employee: req.user._id };
    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      query.status = status;
    }

    const total = await Leave.countDocuments(query);
    const leaves = await Leave.find(query)
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      leaves,
    });
  } catch (error) {
    console.error('Get my leaves error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching leaves.' });
  }
});

// @route  GET /api/leaves
// @desc   Employer: Get all employee leave requests
// @access Employer only
router.get('/', restrictTo('employer'), async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      query.status = status;
    }

    const total = await Leave.countDocuments(query);
    const leaves = await Leave.find(query)
      .populate('employee', 'name email department')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      leaves,
    });
  } catch (error) {
    console.error('Get all leaves error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching leaves.' });
  }
});

// @route  PATCH /api/leaves/:id/status
// @desc   Employer: Approve or reject a leave request
// @access Employer only
router.patch(
  '/:id/status',
  restrictTo('employer'),
  [
    body('status')
      .isIn(['approved', 'rejected'])
      .withMessage('Status must be approved or rejected'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      const leave = await Leave.findById(req.params.id);

      if (!leave) {
        return res.status(404).json({ success: false, message: 'Leave request not found.' });
      }

      if (leave.status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: `This leave has already been ${leave.status}.`,
        });
      }

      leave.status = req.body.status;
      leave.reviewedBy = req.user._id;
      leave.reviewNote = req.body.reviewNote || '';
      await leave.save();

      await leave.populate('employee', 'name email department');
      await leave.populate('reviewedBy', 'name email');

      res.status(200).json({ success: true, leave });
    } catch (error) {
      console.error('Update leave status error:', error);
      res.status(500).json({ success: false, message: 'Server error updating leave status.' });
    }
  }
);

// @route  DELETE /api/leaves/:id
// @desc   Employee: Cancel a pending leave application
// @access Employee only
router.delete('/:id', restrictTo('employee'), async (req, res) => {
  try {
    const leave = await Leave.findOne({ _id: req.params.id, employee: req.user._id });

    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found.' });
    }

    if (leave.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending leave requests can be cancelled.',
      });
    }

    await leave.deleteOne();
    res.status(200).json({ success: true, message: 'Leave request cancelled successfully.' });
  } catch (error) {
    console.error('Delete leave error:', error);
    res.status(500).json({ success: false, message: 'Server error cancelling leave.' });
  }
});

module.exports = router;
