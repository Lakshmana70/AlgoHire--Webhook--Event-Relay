const db = require('../config/db');
const redis = require('../config/redis');
const { addWebhookJob } = require('../services/queue.service');
const { v4: uuidv4 } = require('uuid');

exports.handleIncomingEvent = async (req, res) => {
    // We expect an idempotency key from the source, e.g., 'source_event_id'
    const { event_type, payload, source_event_id } = req.body;

    if (!event_type || !payload) {
        return res.status(400).json({ error: 'Missing event_type or payload' });
    }

    try {
        // 1. Idempotency Check
        const idempotencyKey = source_event_id || uuidv4();
        const existingEvent = await db.query(
            'SELECT event_id FROM events WHERE idempotency_key = $1', 
            [idempotencyKey]
        );
        
        if (existingEvent.rows.length > 0) {
            console.log(`Duplicate event received: ${idempotencyKey}`);
            return res.status(200).json({ 
                message: 'Event already processed', 
                event_id: existingEvent.rows[0].event_id 
            });
        }

        // 2. Store the Event
        const newEvent = await db.query(
            'INSERT INTO events (event_type, payload, idempotency_key) VALUES ($1, $2, $3) RETURNING *',
            [event_type, payload, idempotencyKey]
        );
        const event = newEvent.rows[0];
        console.log(`Stored new event: ${event.event_id}`);

        // 3. Find Subscribers (with Caching)
        const cacheKey = `subs:${event_type}`;
        let subscribers;

        const cachedSubscribers = await redis.get(cacheKey);

        if (cachedSubscribers) {
            subscribers = JSON.parse(cachedSubscribers);
        } else {
            const dbResult = await db.query(
                'SELECT * FROM webhook_subscriptions WHERE event_type = $1 AND is_active = TRUE',
                [event_type]
            );
            subscribers = dbResult.rows;
            // Cache for 5 minutes
            await redis.set(cacheKey, JSON.stringify(subscribers), 'EX', 300);
        }

        // 4. Add to Queue for Dispatch
        console.log(`Found ${subscribers.length} subscribers for ${event_type}`);
        for (const subscription of subscribers) {
            await addWebhookJob({
                event: event,
                subscription: subscription
            });
        }

        res.status(202).json({ 
            message: 'Event accepted for processing', 
            event_id: event.event_id 
        });

    } catch (err) {
        console.error('Error handling event:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
};