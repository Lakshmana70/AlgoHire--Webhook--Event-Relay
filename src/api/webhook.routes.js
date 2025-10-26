const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhook.controller');

// POST /api/webhooks/subscribe
// Allows external clients to register new webhooks
router.post('/subscribe', webhookController.subscribe);

module.exports = router;