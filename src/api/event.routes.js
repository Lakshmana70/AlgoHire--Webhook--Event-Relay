const express = require('express');
const router = express.Router();
const eventController = require('../controllers/event.controller');

// POST /api/events/
// Receives events from internal AlgoHire modules
router.post('/', eventController.handleIncomingEvent);

module.exports = router;