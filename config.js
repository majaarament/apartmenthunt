// config.js - Search Configuration
// Customize your apartment search criteria here

module.exports = {
  // Search Location
  location: {
    target_address: 'Enge Park 341, 1098 XG Amsterdam',
    target_name: 'Amsterdam Science Park (UvA)',
    target_lat: 52.3562,
    target_lng: 4.9477,
    max_commute_minutes: 22
  },

  // Budget Options
  budget: {
    // Option 1: Shared 2-bedroom
    shared_2bed: {
      max_rent: 2250,
      bedrooms: 2,
      type: 'shared'
    },
    // Option 2: Private 1-bed/studio
    private_1bed: {
      max_rent: 1150,
      bedrooms: [1, 0], // 1-bed or studio
      type: 'private'
    }
  },

  // Minimum valid rent (filters out suspiciously cheap listings)
  min_rent: 300,

  // Move-in date
  move_in_date: '2026-07-01',

  // Platforms to scrape
  platforms: {
    funda: {
      enabled: true,
      url: 'https://www.funda.nl/en/huur/amsterdam/',
      name: 'Funda.nl'
    },
    pararius: {
      enabled: true,
      url: 'https://www.pararius.com/apartments/amsterdam/apartment',
      name: 'Pararius'
    },
    kamernet: {
      enabled: true,
      url: 'https://kamernet.nl/en/for-rent/apartment-amsterdam',
      name: 'Kamernet.nl'
    },
    marktplaats: {
      enabled: true,
      url: 'https://www.marktplaats.nl/l/huizen-en-kamers/huizen-te-huur/f/amsterdam/4548/',
      name: 'Marktplaats.nl'
    },
    housinganywhere: {
      enabled: true,
      url: 'https://housinganywhere.com/s/Amsterdam--Netherlands',
      name: 'HousingAnywhere'
    },
    woonpioniers: {
      enabled: false,
      url: 'https://www.woonpioniers.nl/',
      name: 'Woonpioniers'
    }
  },

  // Your profile (for email outreach v2)
  profile: {
    name: 'Your Name',
    age: 21,
    nationality: 'German',
    status: 'Master\'s Student',
    employment: 'Self-employed, Co-founder of Summit Studios',
    guarantor_income: 90000, // Annual income
    guarantor_available: true,
    roommate_guarantor: true,
    roommate_guarantor_income: 90000,
    contact_email: 'your.email@example.com',
    phone: '+49...'
  },

  // Email settings (for v2)
  email: {
    service: 'sendgrid', // or 'smtp'
    sendgrid_api_key: 'YOUR_API_KEY',
    smtp: {
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: 'your-email@gmail.com',
        pass: 'your-app-password'
      }
    },
    from_email: 'your-email@example.com',
    from_name: 'Your Name'
  },

  // Email template customization (v2)
  email_templates: {
    tone: 'professional', // 'professional', 'casual', 'friendly'
    language: 'english', // 'english', 'dutch'
    highlight_strengths: [
      'Reliable and responsible tenant',
      'Strong financial backing',
      'Employed/Student with stable income',
      'References available'
    ]
  },

  // Notification preferences
  notifications: {
    enable_email_alerts: true,
    alert_frequency: 'daily', // 'hourly', 'daily', 'weekly'
    send_to: 'your-email@example.com'
  },

  // Scraping behavior
  scraping: {
    interval_minutes: 120, // Check for new listings every 2 hours
    timeout_seconds: 10,
    user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  },

  // Filtering preferences
  filtering: {
    // Keywords to exclude (e.g., 'storage room', 'parking only')
    exclude_keywords: ['storage', 'parking', 'office', 'commercial'],
    // Keywords to prioritize (e.g., 'furnished', 'new')
    prefer_keywords: ['furnished', 'new', 'renovated', 'garden']
  },

  // API Keys (optional, for enhanced features)
  api_keys: {
    google_maps: process.env.GOOGLE_MAPS_API_KEY || '',
    sendgrid: process.env.SENDGRID_API_KEY || '',
    telegram_bot: process.env.TELEGRAM_BOT_TOKEN || '' // for notifications
  }
};
