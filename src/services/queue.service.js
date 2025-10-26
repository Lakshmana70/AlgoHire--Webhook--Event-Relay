const { Queue } = require('bullmq');
const redisConnection = require('../config/redis');

// This queue holds all "dispatch" jobs
const webhookQueue = new Queue('webhook-dispatch', { 
  connection: redisConnection 
});

/**
 * Adds a new webhook job to the queue.
 * @param {object} jobData - { subscription, event }
 */
const addWebhookJob = async (jobData) => {
  await webhookQueue.add('dispatch-webhook', jobData, {
   
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 1000, 
    },
  });
  console.log(`Added job to queue for event: ${jobData.event.event_id}`);
};

module.exports = {
  webhookQueue,
  addWebhookJob
};