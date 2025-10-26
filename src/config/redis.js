const { Redis } = require('ioredis');

const connection = new Redis({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
  maxRetriesPerRequest: null
});

connection.on('connect', () => console.log('Connected to Redis'));
// connection.on('error', (err) => console.error('Redis connection error:', err));

module.exports = connection;