const { Worker } = require('bullmq');
const axios = require('axios');
const redisConnection = require('../config/redis');
const db = require('../config/db'); // Import the DB pool
const { generateHmacSignature } = require('../utils/security');

// This function processes one job at a time
const processJob = async (job) => {
    const { event, subscription } = job.data;
    const payload = JSON.stringify(event.payload);

    // 1. Generate HMAC Signature
    const signature = generateHmacSignature(subscription.secret_key, payload);

    let status_code, response_body, is_success;

    try {
        // 2. Send the Webhook
        const response = await axios.post(
            subscription.target_url,
            payload,
            {
                headers: {
                    'Content-Type': 'application/json',
                    'X-AlgoHire-Signature': signature,
                    'X-AlgoHire-Event-Id': event.event_id
                },
                timeout: 5000 // 5-second timeout
            }
        );

        status_code = response.status;
        response_body = JSON.stringify(response.data);
        is_success = (status_code >= 200 && status_code < 300);

    } catch (error) {
        is_success = false;
        if (error.response) {
            status_code = error.response.status;
            response_body = JSON.stringify(error.response.data);
        } else if (error.request) {
            status_code = null;
            response_body = 'No response received from server.';
        } else {
            status_code = null;
            response_body = error.message;
        }

        // If it fails, throw an error so BullMQ retries the job.
        if (job.attemptsMade < job.opts.attempts - 1) {
            console.log(`Attempt ${job.attemptsMade + 1} failed for job ${job.id}. Retrying...`);
            throw new Error(response_body);
        }
    }

    // 3. Log the (final) Delivery Attempt
    try {
        await db.query(
            'INSERT INTO delivery_logs (subscription_id, event_id, status_code, response_body, is_success) VALUES ($1, $2, $3, $4, $5)',
            [subscription.subscription_id, event.event_id, status_code, response_body, is_success]
        );
    } catch (logError) {
        console.error('Failed to write to delivery_logs:', logError);
    }

    if (!is_success) {
        console.error(`Failed to deliver webhook ${job.id} to ${subscription.target_url} after all attempts.`);
    } else {
        console.log(`Successfully delivered webhook ${job.id} to ${subscription.target_url}`);
    }
};

// Start the worker
const startWorker = () => {
    console.log('Starting webhook worker...');
    
    new Worker('webhook-dispatch', processJob, {
        connection: redisConnection,
        concurrency: 10 // Process up to 10 jobs at the same time
    });
};

// This allows the file to be run directly
startWorker();