# 🚀 Quick Start Guide - Amsterdam Apartment Hunter

## 5-Minute Setup

### macOS / Linux
```bash
# 1. Navigate to project folder
cd apartment-hunter

# 2. Run quick start script
bash start.sh

# 3. Open browser
# Go to: http://localhost:5000
```

### Windows
```bash
# 1. Navigate to project folder
cd apartment-hunter

# 2. Run quick start script
start.bat

# 3. Open browser
# Go to: http://localhost:5000
```

---

## First Time Using It

1. **Wait for server to start** - You'll see:
   ```
   🚀 Server running at http://localhost:5000
   📊 Dashboard: http://localhost:5000
   ```

2. **Open browser** - Go to `http://localhost:5000`

3. **Click "🔍 Scrape Listings"** - This finds apartments on all platforms

4. **Wait 30-60 seconds** - Scraping takes time, browser shows spinner

5. **See results** - Dashboard displays all matching apartments with:
   - Address
   - Monthly rent
   - Platform source
   - Commute time to Science Park
   - Link to original listing

---

## Understanding the Dashboard

### Stats Cards (Top)
- **Total Listings**: How many apartments were found
- **Avg Rent**: Average monthly rent
- **Avg Commute**: Average bike time to Science Park
- **Price Range**: Cheapest to most expensive

### Listings Table
Each row is an apartment:
- Click **address** → Opens listing on original site
- Click **View** → See details + add notes
- Click **Exclude** → Hide apartment you're not interested in

### Filter Box
Type part of an address to search, e.g.:
- "plantage" → Shows addresses with "plantage"
- "600" → Shows apartments in 600 price range (if address had numbers)

---

## What Gets Scraped

### Platforms (Updated Daily)
1. **Funda.nl** - Largest rental market
2. **Kamernet.nl** - Student/young professional housing
3. **HousingAnywhere** - International platform
4. **Marktplaats.nl** - Classifieds
5. **Woonpioniers.nl** - Community housing

### Filtering Applied Automatically
✅ Within €1,150/month (1-bed/studio)  
✅ Within €2,250/month (2-bed shared)  
✅ Within 22-minute bike ride to Science Park  
✅ Not spam/fake listings (€300+ minimum)  

### Deduplication
- **Removes duplicates** - Same apartment posted on multiple sites counted once
- **Tracks source** - You still see which platform listed it first

---

## Your Search Profile

The system knows about you:
- **21 years old** - German Master's student
- **Summit Studios** - Co-founder, self-employed
- **Guarantor**: €90k annual income (both you and roommate)
- **Move-in**: July 1st, 2026
- **Location**: Within 22 min bike ride of Science Park
- **Budget**: €2,250 max for 2-bed shared OR €1,150 for 1-bed/studio

This info is used later for automated outreach (v2).

---

## Common Questions

### Q: How often should I scrape?
**A**: Once daily is fine. Scraping takes 30-60 seconds. The server can handle running every hour if you want real-time updates.

### Q: Why are some apartments showing high commute times?
**A**: The commute calculation is currently estimated (not using real Google Maps data). Once you integrate Google Maps API, it'll be accurate.

### Q: Can I edit listings?
**A**: Yes! Click "View" on any listing to:
- Add personal notes
- Exclude apartments you don't like
- View full details

### Q: Is my data private?
**A**: Yes! Everything is stored locally in `apartments.db` on your computer. Nothing is sent to the cloud.

### Q: Can I export the listings?
**A**: Not yet (v2 feature), but you can:
1. Open SQLite database viewer
2. Query the `listings` table
3. Export as CSV

---

## Troubleshooting

### "npm: command not found"
→ Node.js not installed. Download from https://nodejs.org/

### "Port 5000 already in use"
→ Another app using port 5000:
```bash
# Kill process using port 5000
lsof -ti:5000 | xargs kill -9

# Or use different port in server.js:
# Change: const PORT = 5000
# To:     const PORT = 5001
```

### Dashboard is blank / Scrape returns 0 results
→ Website structure might have changed:
1. Check if sites are accessible normally (not blocked)
2. Open browser DevTools (F12)
3. Go to Network tab
4. Click Scrape again
5. Look for failed requests

→ Try VPN if outside Netherlands (some sites block international IPs)

### Database errors
→ Stop server (`Ctrl+C`) and restart

---

## Next Steps (v2 Features)

Once you have listings, add:

### Phase 1: Outreach Automation
- [ ] Auto-generate personalized emails to landlords
- [ ] Track which landlords you've contacted
- [ ] Log responses in dashboard
- [ ] Follow-up reminders

### Phase 2: Map Integration
- [ ] Show listings on interactive map
- [ ] Visualize 22-minute commute radius
- [ ] Better route planning

### Phase 3: Smart Matching
- [ ] AI scoring system (1-10 rating)
- [ ] Personalized recommendations
- [ ] Learn from your preferences

### Phase 4: Notifications
- [ ] Email alerts for new matches
- [ ] Telegram/SMS notifications
- [ ] Real-time updates

---

## Project Structure

```
apartment-hunter/
├── server.js             ← Main backend server
├── scrapers.js           ← Scraping logic (5 platforms)
├── commute.js            ← Distance calculations
├── config.js             ← Search settings
├── package.json          ← Dependencies list
├── README.md             ← Full documentation
├── public/
│   └── index.html        ← Frontend dashboard
├── apartments.db         ← Local database (auto-created)
└── start.sh / start.bat  ← Quick start scripts
```

---

## Commands Reference

```bash
# Start server
npm start

# Start with auto-reload (development)
npm run dev

# Run manual scrape
npm run scrape

# Reset database
npm run reset-db

# Stop server
Ctrl + C
```

---

## Your Info (For Landlords Later)

Keep this handy for outreach emails:

**Name**: [Your name]  
**Age**: 21  
**Background**: German Master's Student  
**Company**: Co-founder at Summit Studios  
**Status**: Self-employed + Studying  
**Guarantor**: €90k/year annual income  
**Available**: July 1st, 2026  
**Duration**: Looking for [1-year / flexible]  
**Roommate**: Yes, has same guarantor support

---

## Support

### Check Logs
Open browser DevTools (F12) → Console tab  
Shows what's happening during scrapes

### Reset Everything
```bash
npm run reset-db    # Clear database
npm start           # Restart fresh
```

### Debug Scraping
In `scrapers.js`, scrapers log their progress:
```
📍 Scraping Funda.nl...
  ✓ Found 45 listings on Funda
```

Check console output when scraping.

---

## That's It! 🎉

You now have a working apartment hunter that:
- ✅ Scrapes 5 platforms
- ✅ Filters by budget & location
- ✅ Calculates commute time
- ✅ Shows results in a dashboard
- ✅ Stores data locally

Next: Customize config.js, then build v2 features!

Good luck with your apartment search! 🏘️
