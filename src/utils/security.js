const crypto = require('crypto');

/**
 * Generates an HMAC-SHA256 signature.
 * @param {string} secret - The client's unique secret key.
 * @param {string} body - The JSON string payload.
 * @returns {string} - The HMAC signature.
 */
const generateHmacSignature = (secret, body) => {
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(body);
    return `sha256=${hmac.digest('hex')}`;
};

module.exports = {
    generateHmacSignature
};