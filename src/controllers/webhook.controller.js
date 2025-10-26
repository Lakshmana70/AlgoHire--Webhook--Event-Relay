const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const redis = require('../config/redis');

exports.subscribe = async (req, res) => {
    const { client_name, target_url, event_type } = req.body;

    if (!client_name || !target_url || !event_type) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
        // Generate a unique secret key for HMAC signing
        const secret_key = `sk_${crypto.randomBytes(24).toString('hex')}`;

        const newSubscription = await db.query(
            'INSERT INTO webhook_subscriptions (client_name, target_url, event_type, secret_key) VALUES ($1, $2, $3, $4) RETURNING *',
            [client_name, target_url, event_type, secret_key]
        );

        // IMPORTANT: Invalidate the cache for this event type
        const cacheKey = `subs:${event_type}`;
        await redis.del(cacheKey);

        res.status(201).json(newSubscription.rows[0]);

    } catch (err) {
        console.error('Error creating subscription:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
};