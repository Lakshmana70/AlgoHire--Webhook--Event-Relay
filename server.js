require('dotenv').config();
const express = require('express');
const apiRoutes = require('./src/api');

const app = express();
const PORT = process.env.PORT || 5000;
const cors=require('cors')

// Middleware to parse JSON bodies
app.use(express.json());
app.use(cors())

// Mount the API routes
app.use('/api', apiRoutes);

// Basic global error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Something broke!');
});

app.listen(PORT, () => {
    console.log(`AlgoHire Relay Server running on port ${PORT}`);
});