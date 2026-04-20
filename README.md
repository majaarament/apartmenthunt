# 🏘️ Amsterdam Apartment Hunter - Setup Guide

## Overview

This is a **full-stack apartment hunting platform** that automatically scrapes listings from major Amsterdam rental sites and displays them on an interactive dashboard.

### What It Does
- 🔍 **Scrapes** listings from Funda, Kamernet, HousingAnywhere, Marktplaats, and Woonpioniers
- 📍 **Filters** listings by price, bedrooms, and location
- 🚴 **Calculates commute time** from each listing to Amsterdam Science Park
- 📊 **Displays** results in an interactive dashboard
- 💾 **Stores** all data locally in SQLite for persistence
- 🔄 **Auto-deduplicates** listings across platforms

### Tech Stack
- **Frontend**: React 18 + Vanilla CSS (no build step needed!)
- **Backend**: Node.js + Express
- **Database**: SQLite3
- **Scraping**: Axios + Cheerio
- **APIs**: Google Maps API (optional, for better commute calculation)

---

## Prerequisites

You need:
- **Node.js** (v14 or higher) - [Download here](https://nodejs.org/)
- **npm** (comes with Node.js)
- **Git** (optional, for cloning)

Check your installation:
```bash
node --version  # Should be v14+
npm --version   # Should be v6+
```

---

## Installation & Setup

### Step 1: Extract Files

All files should be in a folder structure like this:
```
apartment-hunter/
├── server.js
├── scrapers.js
├── commute.js
├── package.json
├── public/
│   └── index.html
└── apartments.db (created automatically)
```

### Step 2: Install Dependencies

Open terminal in the project folder and run:

```bash
npm install
```

This installs:
- `express` - Web server
- `axios` - HTTP requests for scraping
- `cheerio` - HTML parsing
- `cors` - Cross-origin requests
- `sqlite3` - Local database
- `nodemon` - Auto-restart on file changes (dev only)

### Step 3: Start the Server

```bash
npm start
```

Expected output:
```
Connected to SQLite database
🚀 Server running at http://localhost:5000
📊 Dashboard: http://localhost:5000
```

### Step 4: Open Dashboard

Go to **http://localhost:5000** in your browser

You should see a dark-themed dashboard with:
- Stats cards (Total Listings, Avg Rent, etc.)
- "Scrape Listings" button
- Empty listings table (for now)

---

## How to Use

### First Run: Scrape Listings

1. Click the **🔍 Scrape Listings** button
2. Wait 30-60 seconds (it scrapes all 5 platforms)
3. Dashboard auto-refreshes with results

Expected results: 50-200+ listings depending on current market

### Filter & View

- **Search by address**: Use the search box to filter listings
- **Click "View"**: See full details for any listing
- **Click address link**: Opens the original listing on the platform website
- **Exclude listing**: Mark listings you're not interested in

### Dashboard Stats

The stat cards show:
- **Total Listings**: Number of apartments found
- **Avg Rent**: Average monthly rent across all listings
- **Avg Commute**: Average bike commute time
- **Price Range**: Minimum and maximum rent

### Table Columns

| Column | Info |
|--------|------|
| **Address** | Apartment location (clickable link) |
| **Platform** | Where it's listed (Funda, Kamernet, etc.) |
| **Rent** | Monthly rent in euros |
| **Bedrooms** | Number of bedrooms |
| **Commute** | Bike commute time to Science Park |
| **Actions** | View/Edit listing |

---

## Search Criteria

The system is configured with:

```
Option 1: 2-bedroom apartment
  - Max rent: €2,250/month
  - Type: Shared apartment

Option 2: 1-bedroom or studio
  - Max rent: €1,150/month
  - Type: Private or shared

Move-in Date: July 1st, 2026
Location: Within 22-minute bike ride from
          Enge Park 341, 1098 XG Amsterdam
          (Amsterdam Science Park)
```

To change these criteria, edit `scrapers.js` in the `filterListings()` function.

---

## Database

### Database File

**apartments.db** - SQLite database created automatically

### Tables

#### `listings` table
Stores scraped apartment listings with:
- `id` - Unique identifier
- `platform` - Source (Funda, Kamernet, etc.)
- `address` - Street address
- `rent` - Monthly rent in euros
- `bedrooms` - Number of bedrooms
- `url` - Link to original listing
- `posted_at` - When listed
- `commute_time` - Bike commute in minutes
- `is_duplicate` - Flag for duplicate listings
- `is_excluded` - Flag for manually excluded listings
- `notes` - Your personal notes

#### `emails` table
For tracking outreach (used later):
- `listing_id` - Which listing
- `email_sent_at` - When email was sent
- `recipient_email` - Landlord's email
- `subject` - Email subject
- `body` - Email content
- `status` - pending/sent/replied
- `response_content` - Landlord's reply

#### `preferences` table
Stores your search settings

### Reset Database

To start fresh:
```bash
npm run reset-db
```

---

## API Endpoints

All endpoints return JSON:

### GET /api/listings
Returns all non-excluded, non-duplicate listings
```json
[
  {
    "id": "funda_abc123",
    "platform": "Funda.nl",
    "address": "Plantage Muidergracht 1, Amsterdam",
    "rent": 1200,
    "bedrooms": 2,
    "url": "https://funda.nl/...",
    "commute_time": 15,
    ...
  }
]
```

### POST /api/scrape
Trigger a new scrape across all platforms
```bash
curl -X POST http://localhost:5000/api/scrape
```

Response:
```json
{
  "success": true,
  "totalScraped": 127,
  "message": "Scrape completed"
}
```

### GET /api/stats
Dashboard statistics
```json
{
  "total_listings": 127,
  "platforms": 5,
  "avg_commute": 16.5,
  "min_rent": 500,
  "max_rent": 2250
}
```

### GET /api/listings/:id
Get full details for one listing

### PUT /api/listings/:id
Update listing (add notes, exclude, etc.)
```bash
curl -X PUT http://localhost:5000/api/listings/funda_abc123 \
  -H "Content-Type: application/json" \
  -d '{"notes": "Good location", "is_excluded": 0}'
```

### GET/POST /api/preferences
Get/save search preferences

---

## Commute Calculation

### How It Works

1. **Geocoding**: Address → Latitude/Longitude
   - Current: Mock (generates random coords)
   - TODO: Integrate Google Maps Geocoding API

2. **Distance**: Calculates straight-line distance using Haversine formula

3. **Commute Time**: Estimates bike time at 15 km/h + buffer

4. **Filter**: Only shows listings within 22-minute commute

### Improve Commute Accuracy

To use real address geocoding:

1. **Get Google Maps API Key**:
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Enable "Maps JavaScript API" and "Geocoding API"
   - Create API key

2. **Update `commute.js`**:
   ```javascript
   const GOOGLE_MAPS_KEY = 'YOUR_API_KEY_HERE';
   
   async function geocodeAddress(address) {
     const response = await axios.get(
       'https://maps.googleapis.com/maps/api/geocode/json',
       { params: { address, key: GOOGLE_MAPS_KEY } }
     );
     // ... parse response
   }
   ```

3. **Calculate real commute times**:
   ```javascript
   async function getRouteTime(from, to) {
     const response = await axios.get(
       'https://maps.googleapis.com/maps/api/directions/json',
       {
         params: {
           origin: from,
           destination: to,
           mode: 'bicycling',
           key: GOOGLE_MAPS_KEY
         }
       }
     );
     // ... extract time from response
   }
   ```

---

## Scraping Platforms

### Supported Sites
- ✅ Funda.nl - Largest rental site
- ✅ Kamernet.nl - Student/young professional housing
- ✅ HousingAnywhere.com - International platform
- ✅ Marktplaats.nl - Classifieds section
- ✅ Woonpioniers.nl - Community-focused

### How Scraping Works

Each platform has its own scraper function:
- `scrapeFunda()` - Parses HTML with Cheerio
- `scrapeKamernet()` - Parses HTML with Cheerio
- `scrapeMarketplaats()` - Parses HTML with Cheerio
- `scrapeHousingAnywhere()` - Uses JSON API
- `scrapeWoonpioniers()` - Parses HTML with Cheerio

### Handling Site Changes

If a site updates its HTML structure, you may need to update CSS selectors:

1. Open the site in browser
2. Right-click → "Inspect Element"
3. Find the listing container and item selectors
4. Update the selectors in the scraper function

Example:
```javascript
// OLD (broken)
$('[data-test-id="object-item"]').each(...)

// NEW (after site redesign)
$('[class*="listing-card"]').each(...)
```

---

## Troubleshooting

### "Port 5000 already in use"
Another app is using the port. Either:
- Kill the process: `lsof -ti:5000 | xargs kill -9`
- Use different port: Edit `server.js`, change `PORT = 5000` to `PORT = 5001`

### Scrape returns 0 results
Possible causes:
1. **Site structure changed** - Selectors in scraper may be outdated
2. **Network blocked** - Try VPN if you're outside Netherlands
3. **Rate limiting** - Some sites block rapid requests; wait a few minutes

Check what's happening:
1. Open browser DevTools (F12)
2. Go to Network tab
3. Click "Scrape Listings"
4. Check if requests to platform URLs are succeeding

### Database errors
If you get "database is locked":
1. Stop the server (`Ctrl+C`)
2. Wait 5 seconds
3. Restart server

### High commute times
This might mean:
- Geocoding is inaccurate (using mock coords)
- Listing address isn't recognized
- Solution: Integrate real Google Maps API

---

## Next Steps (v2 Features)

Once you have listings working, you can add:

### 1. **Email Outreach**
- Generate personalized emails for each listing
- Send via SendGrid or Gmail SMTP
- Track responses

### 2. **Map View**
- Show listings on interactive map
- Visualize 22-minute commute radius
- Show Science Park location

### 3. **Email Notifications**
- Get alerts for new listings matching criteria
- Set preferred notification times

### 4. **Better Filtering**
- Filter by: rent, bedrooms, amenities, neighborhood
- Save custom filters
- Bookmark favorite listings

### 5. **AI Scoring**
- Rate listings 1-10 based on your preferences
- Suggest top matches
- Learn from your behavior

### 6. **Export & Backup**
- Export listings to CSV/Excel
- Save email templates
- Backup database

---

## Development

### File Structure
```
.
├── server.js              # Express server & API routes
├── scrapers.js            # Platform-specific scrapers
├── commute.js             # Distance & commute calculations
├── package.json           # Dependencies
├── apartments.db          # SQLite database (auto-created)
└── public/
    └── index.html         # React frontend (all-in-one)
```

### Edit Styling
All CSS is in `public/index.html` in the `<style>` tag

### Edit Scraper Logic
Edit `scrapers.js` to:
- Change price filters
- Add new platforms
- Update HTML selectors

### Add New Endpoint
Add to `server.js`:
```javascript
app.get('/api/my-endpoint', (req, res) => {
  res.json({ data: 'here' });
});
```

### Run in Dev Mode
```bash
npm run dev
```

This uses `nodemon` to auto-restart server when files change.

---

## Your Profile (For Outreach)

When you reach v2 (Email Outreach), use this info:

**Name**: [Your name]
**Age**: 21 years old
**Background**: German Master's student
**Studies**: [Your program]
**Employment**: Self-employed, Co-founder of Summit Studios
**Guarantor**: €90k annual income
**Guarantor (roommate)**: €90k annual income

This shows landlords you're financially stable and serious.

---

## Support & Debugging

### Enable Debug Logging
Edit `server.js`, add before `app.listen()`:
```javascript
const originalLog = console.log;
console.log = function(...args) {
  originalLog(new Date().toISOString(), ...args);
};
```

### Check Network Requests
In browser DevTools (F12):
1. Go to Network tab
2. Click "Scrape"
3. See which URLs are called
4. Check response status and content

### View Database
```bash
# Install SQLite CLI
brew install sqlite3  # macOS
# or apt install sqlite3  # Ubuntu

# Open database
sqlite3 apartments.db

# List tables
.tables

# Query listings
SELECT address, rent, platform, commute_time FROM listings LIMIT 5;

# Exit
.exit
```

---

## License

MIT - Use freely for personal projects

---

## Questions?

This is a working MVP! If something breaks:

1. Check the console for error messages
2. Review the "Troubleshooting" section
3. Check if the scraping sites changed their structure
4. Try resetting the database with `npm run reset-db`

Good luck with your apartment search! 🍀
