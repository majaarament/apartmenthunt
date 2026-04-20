const express = require('express');
const cors = require('cors');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { scrapeAllPlatforms } = require('./scrapers');
const { calculateCommute } = require('./commute');

const app = express();
const DEFAULT_PORT = parseInt(process.env.PORT || '5000', 10);
const PUBLIC_DIR = path.join(__dirname, 'public');
const FRONTEND_INDEX = fs.existsSync(path.join(PUBLIC_DIR, 'index.html'))
  ? path.join(PUBLIC_DIR, 'index.html')
  : path.join(__dirname, 'index.html');

// Middleware
app.use(cors());
app.use(express.json());

// Database setup
const dbPath = path.join(__dirname, 'apartments.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error('Database connection error:', err);
  else console.log('Connected to SQLite database');
});

// Initialize database tables
db.serialize(() => {
  // Listings table
  db.run(`
    CREATE TABLE IF NOT EXISTS listings (
      id TEXT PRIMARY KEY,
      platform TEXT NOT NULL,
      address TEXT NOT NULL,
      rent INTEGER NOT NULL,
      bedrooms INTEGER,
      url TEXT UNIQUE NOT NULL,
      posted_at DATETIME,
      scraped_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      raw_data TEXT,
      commute_time INTEGER,
      is_duplicate INTEGER DEFAULT 0,
      is_excluded INTEGER DEFAULT 0,
      notes TEXT
    )
  `);

  // Email tracking table
  db.run(`
    CREATE TABLE IF NOT EXISTS emails (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id TEXT NOT NULL,
      email_sent_at DATETIME,
      recipient_email TEXT,
      subject TEXT,
      body TEXT,
      status TEXT DEFAULT 'pending',
      response_received_at DATETIME,
      response_content TEXT,
      FOREIGN KEY (listing_id) REFERENCES listings(id)
    )
  `);

  // Search preferences table
  db.run(`
    CREATE TABLE IF NOT EXISTS preferences (
      key TEXT PRIMARY KEY,
      value TEXT
    )
  `);
});

// Routes

// Get all active listings
app.get('/api/listings', (req, res) => {
  const query = `
    SELECT * FROM listings 
    WHERE is_excluded = 0 AND is_duplicate = 0
    ORDER BY commute_time ASC, posted_at DESC
  `;
  db.all(query, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Get listing details with email history
app.get('/api/listings/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM listings WHERE id = ?', [id], (err, listing) => {
    if (err) return res.status(500).json({ error: err.message });
    
    db.all('SELECT * FROM emails WHERE listing_id = ? ORDER BY email_sent_at DESC', [id], (err, emails) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ listing, emails });
    });
  });
});

// Trigger scrape
app.post('/api/scrape', async (req, res) => {
  try {
    console.log('🔍 Starting scrape...');
    const newListings = await scrapeAllPlatforms();
    
    // Save to database after commute calculation finishes for each listing.
    const insertResults = await Promise.all(
      newListings.map(async (listing) => {
        const commuteResult = await calculateCommute(listing.address);

        return new Promise((resolve, reject) => {
          db.run(`
            INSERT OR IGNORE INTO listings 
            (id, platform, address, rent, bedrooms, url, posted_at, raw_data, commute_time)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [
            listing.id,
            listing.platform,
            listing.address,
            listing.rent,
            listing.bedrooms,
            listing.url,
            listing.posted_at,
            JSON.stringify(listing),
            commuteResult.commute_time
          ], function(err) {
            if (err) {
              console.error('Insert error:', err);
              reject(err);
              return;
            }

            resolve(this.changes || 0);
          });
        });
      })
    );

    const addedCount = insertResults.reduce((sum, changes) => sum + changes, 0);

    res.json({ 
      success: true, 
      totalScraped: newListings.length,
      addedCount,
      message: 'Scrape completed'
    });
  } catch (error) {
    console.error('Scrape error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get dashboard stats
app.get('/api/stats', (req, res) => {
  db.all(`
    SELECT 
      COUNT(*) as total_listings,
      COUNT(DISTINCT platform) as platforms,
      AVG(rent) as avg_rent,
      AVG(commute_time) as avg_commute,
      MIN(rent) as min_rent,
      MAX(rent) as max_rent
    FROM listings
    WHERE is_excluded = 0 AND is_duplicate = 0
  `, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows[0]);
  });
});

// Update listing notes
app.put('/api/listings/:id', (req, res) => {
  const { id } = req.params;
  const { notes, is_excluded } = req.body;
  
  db.run('UPDATE listings SET notes = ?, is_excluded = ? WHERE id = ?', 
    [notes, is_excluded ? 1 : 0, id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    }
  );
});

// Get preferences
app.get('/api/preferences', (req, res) => {
  db.all('SELECT * FROM preferences', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const prefs = {};
    rows.forEach(row => prefs[row.key] = row.value);
    res.json(prefs);
  });
});

// Save preferences
app.post('/api/preferences', (req, res) => {
  const prefs = req.body;
  for (const [key, value] of Object.entries(prefs)) {
    db.run('INSERT OR REPLACE INTO preferences (key, value) VALUES (?, ?)', 
      [key, value], (err) => {
        if (err) console.error('Preference save error:', err);
      }
    );
  }
  res.json({ success: true });
});

// Serve static frontend
if (fs.existsSync(PUBLIC_DIR)) {
  app.use(express.static(PUBLIC_DIR));
}

app.get('/', (req, res) => {
  res.sendFile(FRONTEND_INDEX);
});

function startServer(port = DEFAULT_PORT, remainingFallbacks = 5) {
  const server = app.listen(port);

  server.once('listening', () => {
    console.log(`🚀 Server running at http://localhost:${port}`);
    console.log(`📊 Dashboard: http://localhost:${port}`);
  });

  server.once('error', (error) => {
    if (error.code === 'EADDRINUSE' && remainingFallbacks > 0) {
      const fallbackPort = port + 1;
      console.warn(`Port ${port} is already in use. Retrying on port ${fallbackPort}...`);
      startServer(fallbackPort, remainingFallbacks - 1);
      return;
    }

    console.error('Server startup error:', error.message);
    process.exit(1);
  });

  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { app, db, startServer, FRONTEND_INDEX };
