const express = require('express');
const crypto = require('crypto');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory Database
// Maps shortCode -> { longUrl, clicks, createdAt }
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
        createdAt: new Date().toISOString()
    });

    const shortUrl = `${req.protocol}://${req.get('host')}/${shortCode}`;
    
    res.json({
        shortCode,
        shortUrl,
        longUrl
    });
});

// 2. GET /api/stats/:shortCode
app.get('/api/stats/:shortCode', (req, res) => {
    const { shortCode } = req.params;
    
    if (urlDatabase.has(shortCode)) {
        const data = urlDatabase.get(shortCode);
        res.json({
            shortCode,
            longUrl: data.longUrl,
            clicks: data.clicks,
            createdAt: data.createdAt
        });
    } else {
        res.status(404).json({ error: 'Short URL not found' });
    }
});

// 3. GET /:shortCode (Redirect)
app.get('/:shortCode', (req, res) => {
    const { shortCode } = req.params;

    if (urlDatabase.has(shortCode)) {
        const data = urlDatabase.get(shortCode);
        // Increment click counter
        data.clicks += 1;
        urlDatabase.set(shortCode, data);

        // Redirect to the long URL using 302 (Temporary Redirect) to ensure 
        // the browser doesn't cache it, allowing us to track every click.
        res.redirect(302, data.longUrl);
    } else {
        // Redirect to home page with an error parameter, or render a simple error
        res.redirect('/?error=notfound');
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
