const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');

// GET /api/admin/subscriptions
router.get('/subscriptions', adminController.getSubscriptions);

// GET /api/admin/logs
router.get('/logs', adminController.getDeliveryLogs);

// POST /api/admin/retry/:logId
router.post('/retry/:logId', adminController.retryFailedWebhook);

module.exports = router;