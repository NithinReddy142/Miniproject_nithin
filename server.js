const express = require('express');
const crypto = require('crypto');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const EXPIRY_HOURS = 24;
const EXPIRY_MS = EXPIRY_HOURS * 60 * 60 * 1000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory Database
// Maps shortCode -> { longUrl, clicks, createdAt, expiresAt }
const urlDatabase = new Map();

// Helper to generate a unique short code
function generateShortCode() {
    let code;
    do {
        // Generate a 6-character url-safe string
        code = crypto.randomBytes(4).toString('base64url').slice(0, 6);
    } while (urlDatabase.has(code)); // ensure no collisions
    return code;
}

function isExpired(entry) {
    return Date.now() > new Date(entry.expiresAt).getTime();
}

function validateShortCode(shortCode) {
    if (!urlDatabase.has(shortCode)) return false;
    const entry = urlDatabase.get(shortCode);
    if (isExpired(entry)) {
        urlDatabase.delete(shortCode);
        return false;
    }
    return true;
}

// 1. POST /api/shorten
app.post('/api/shorten', (req, res) => {
    let { longUrl } = req.body;

    if (!longUrl) {
        return res.status(400).json({ error: 'URL is required' });
    }

    // Add protocol if missing to ensure it's a valid redirect later
    if (!/^https?:\/\//i.test(longUrl)) {
        longUrl = 'http://' + longUrl;
    }

    try {
        new URL(longUrl); // simple validation
    } catch (e) {
        return res.status(400).json({ error: 'Invalid URL format' });
    }

    const shortCode = generateShortCode();
    
    urlDatabase.set(shortCode, {
        longUrl,
        clicks: 0,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + EXPIRY_MS).toISOString()
    });

    const shortUrl = `${req.protocol}://${req.get('host')}/${shortCode}`;
    
    res.json({
        shortCode,
        shortUrl,
        longUrl,
        expiresAt: urlDatabase.get(shortCode).expiresAt
    });
});

// 2. GET /api/stats/:shortCode
app.get('/api/stats/:shortCode', (req, res) => {
    const { shortCode } = req.params;
    
    if (!validateShortCode(shortCode)) {
        return res.status(404).json({ error: 'Short URL not found or expired' });
    }

    const data = urlDatabase.get(shortCode);
    res.json({
        shortCode,
        longUrl: data.longUrl,
        clicks: data.clicks,
        createdAt: data.createdAt,
        expiresAt: data.expiresAt
    });
});

// 3. GET /:shortCode (Redirect)
app.get('/:shortCode', (req, res) => {
    const { shortCode } = req.params;

    if (!validateShortCode(shortCode)) {
        return res.redirect('/?error=notfound');
    }

    const data = urlDatabase.get(shortCode);
    // Increment click counter
    data.clicks += 1;
    urlDatabase.set(shortCode, data);

    // Redirect to the long URL using 302 (Temporary Redirect) to ensure 
    // the browser doesn't cache it, allowing us to track every click.
    res.redirect(302, data.longUrl);
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
