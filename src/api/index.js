const express = require('express');
const eventRoutes = require('./event.routes');
const webhookRoutes = require('./webhook.routes');
const adminRoutes = require('./admin.routes');

const router = express.Router();

router.use('/events', eventRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/admin', adminRoutes);

module.exports = router;