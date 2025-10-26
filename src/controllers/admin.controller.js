const db = require('../config/db');
const { addWebhookJob } = require('../services/queue.service');

// GET /api/admin/subscriptions
exports.getSubscriptions = async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM webhook_subscriptions ORDER BY created_at DESC'
    );
    res.status(200).json(rows);
  } catch (err) {
    console.error('Error fetching subscriptions:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /api/admin/logs
exports.getDeliveryLogs = async (req, res) => {
  try {
    // Fetches all logs, newest first.
    // In a real app, you'd add pagination here.
    const { rows } = await db.query(
      'SELECT * FROM delivery_logs ORDER BY attempt_at DESC'
    );
    res.status(200).json(rows);
  } catch (err) {
    console.error('Error fetching delivery logs:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/admin/retry/:logId
exports.retryFailedWebhook = async (req, res) => {
  const { logId } = req.params;

  try {
    // 1. Get the failed log entry
    const logResult = await db.query(
      'SELECT event_id, subscription_id FROM delivery_logs WHERE log_id = $1',
      [logId]
    );

    if (logResult.rows.length === 0) {
      return res.status(404).json({ error: 'Log entry not found' });
    }
    const { event_id, subscription_id } = logResult.rows[0];

    // 2. Get the original event payload
    const eventResult = await db.query(
      'SELECT * FROM events WHERE event_id = $1',
      [event_id]
    );

    // 3. Get the subscription details
    const subResult = await db.query(
      'SELECT * FROM webhook_subscriptions WHERE subscription_id = $1',
      [subscription_id]
    );

    if (eventResult.rows.length === 0 || subResult.rows.length === 0) {
      return res.status(404).json({ error: 'Event or Subscription not found' });
    }

    const event = eventResult.rows[0];
    const subscription = subResult.rows[0];

    // 4. Add the job back to the queue
    await addWebhookJob({
      event: event,
      subscription: subscription
    });

    res.status(200).json({ message: 'Webhook retry queued successfully' });

  } catch (err) {
    console.error('Error retrying webhook:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};