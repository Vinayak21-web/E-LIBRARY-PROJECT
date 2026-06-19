const http = require('http');
const fs = require('fs');
const path = require('path');
const https = require('https');

const PORT = 3000;

const RAZORPAY_KEY_ID = 'rzp_live_ShHm70pW5y81n7';
const RAZORPAY_KEY_SECRET = 'HUoWOflFIb1uAf1B4KNtic28';

const mimeTypes = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml'
};

function createRazorpayOrder(amount, planName, callback) {
    const options = {
        hostname: 'api.razorpay.com',
        path: '/v1/orders',
        method: 'POST',
        auth: `${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`,
        headers: {
            'Content-Type': 'application/json'
        }
    };

    const req = https.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => callback(null, JSON.parse(data)));
    });

    req.on('error', callback);
    req.write(JSON.stringify({
        amount: amount * 100,
        currency: 'INR',
        receipt: `receipt_${Date.now()}`,
        notes: { planName }
    }));
    req.end();
}

const server = http.createServer((req, res) => {
    if (req.url === '/api/create-order' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            try {
                const { amount, planName } = JSON.parse(body);
                createRazorpayOrder(amount, planName, (err, order) => {
                    if (err) {
                        res.writeHead(500);
                        res.end(JSON.stringify({ error: err.message }));
                    } else {
                        res.writeHead(200, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({
                            id: order.id,
                            amount: order.amount,
                            currency: order.currency,
                            key_id: RAZORPAY_KEY_ID
                        }));
                    }
                });
            } catch (e) {
                res.writeHead(400);
                res.end(JSON.stringify({ error: 'Invalid request' }));
            }
        });
        return;
    }

    if (req.url === '/api/key-id') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ keyId: RAZORPAY_KEY_ID }));
        return;
    }

    let filePath = req.url === '/' ? '/index.html' : req.url;
    filePath = path.join(__dirname, filePath);
    
    const ext = path.extname(filePath);
    const contentType = mimeTypes[ext] || 'text/plain';
    
    fs.readFile(filePath, (err, content) => {
        if (err) {
            if (err.code === 'ENOENT') {
                res.writeHead(404);
                res.end('File not found');
            } else {
                res.writeHead(500);
                res.end('Server error');
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content);
        }
    });
});

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});