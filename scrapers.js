const axios = require('axios');
const cheerio = require('cheerio');

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8'
};
const REQUEST_TIMEOUT_MS = 15000;

// Helper to generate unique listing ID
function generateId(platform, url) {
  return `${platform}_${Buffer.from(url).toString('base64').substring(0, 20)}`;
}

async function fetchHtml(url, extraConfig = {}) {
  const response = await axios.get(url, {
    timeout: REQUEST_TIMEOUT_MS,
    headers: {
      ...DEFAULT_HEADERS,
      ...(extraConfig.headers || {})
    },
    ...extraConfig
  });

  return response.data;
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
}

function extractNextData(html) {
  const $ = cheerio.load(html);
  return parseJson($('#__NEXT_DATA__').html() || '');
}

function extractWindowJsonParse(html, variableName) {
  const marker = variableName ? `window.${variableName}` : null;
  const start = marker ? html.indexOf(marker) : -1;
  const parseCallStart = html.indexOf('JSON.parse(', start >= 0 ? start : 0);
  if (parseCallStart === -1) return null;

  const literalStart = html.indexOf('"', parseCallStart);
  if (literalStart === -1) return null;

  let escaped = false;
  let literalEnd = -1;
  for (let index = literalStart + 1; index < html.length; index += 1) {
    const char = html[index];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (char === '\\') {
      escaped = true;
      continue;
    }
    if (char === '"') {
      literalEnd = index;
      break;
    }
  }

  if (literalEnd === -1) return null;

  const quotedPayload = html.slice(literalStart, literalEnd + 1);
  const decodedPayload = parseJson(quotedPayload);
  if (typeof decodedPayload !== 'string') return null;

  return parseJson(decodedPayload);
}

function uniqueById(listings) {
  const seen = new Set();
  return listings.filter((listing) => {
    if (!listing?.id || seen.has(listing.id)) return false;
    seen.add(listing.id);
    return true;
  });
}

function extractNumericValue(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;

  const digits = String(value).replace(/[^0-9]/g, '');
  return digits ? parseInt(digits, 10) : null;
}

function toIsoDate(value) {
  if (!value) return new Date().toISOString();
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function buildAbsoluteUrl(origin, path) {
  if (!path) return origin;
  return path.startsWith('http') ? path : `${origin}${path}`;
}

function buildKamernetListingUrl(item) {
  if (!item?.listingId || !item?.streetSlug || !item?.citySlug) {
    return 'https://kamernet.nl/en/for-rent/apartment-amsterdam';
  }

  return `https://kamernet.nl/en/for-rent/apartment-${item.citySlug}/${item.streetSlug}/apartment-${item.listingId}`;
}

function parseMarktplaatsAddress(title, region = 'Amsterdam') {
  const streetMatch = title.match(/(?:Appartement|Woning|Studio|Kamer)\s+(.+?)\s+In\s+Amsterdam/i);
  if (streetMatch) {
    return `${streetMatch[1]}, ${region}`;
  }

  return title.includes(region) ? title : `${title}, ${region}`;
}

function parseBedroomCount(value) {
  const parsed = extractNumericValue(value);
  return parsed && parsed > 0 ? parsed : null;
}

function parseMarktplaatsListings(html) {
  const $ = cheerio.load(html);
  const scripts = $('script[type="application/ld+json"]').toArray();

  for (const script of scripts) {
    const payload = parseJson($(script).contents().text());
    if (!payload) continue;

    if (payload['@type'] === 'ItemList' && Array.isArray(payload.itemListElement)) {
      return payload.itemListElement
        .map((entry) => entry.item)
        .filter(Boolean)
        .map((item) => {
          const rent = extractNumericValue(item.offers?.price);
          const region = item.address?.addressRegion || 'Amsterdam';

          return {
            id: generateId('marktplaats', item.url),
            platform: 'Marktplaats.nl',
            address: parseMarktplaatsAddress(item.name || 'Unknown', region),
            rent: rent && rent >= 10000 ? Math.round(rent / 100) : rent || 0,
            bedrooms: parseBedroomCount(item.numberOfRooms),
            url: buildAbsoluteUrl('https://www.marktplaats.nl', item.url),
            posted_at: new Date().toISOString()
          };
        })
        .filter((listing) => listing.rent > 0);
    }
  }

  return [];
}

function findHousingAnywhereResults(node, seen = new Set()) {
  if (!node || typeof node !== 'object') return null;
  if (seen.has(node)) return null;
  seen.add(node);

  if (Array.isArray(node.listings) && node.listings.every((item) => item && typeof item === 'object')) {
    const viableListings = node.listings.filter((item) =>
      (item.listingPath || item.path || item.unitTypePath) &&
      (item.priceEUR || item.price || item.minPrice)
    );

    if (viableListings.length > 0) {
      return viableListings;
    }
  }

  if (Array.isArray(node.results) && node.results.every((item) => item && typeof item === 'object')) {
    const viableResults = node.results.filter((item) =>
      (item.listingPath || item.path || item.unitTypePath) &&
      (item.priceEUR || item.price || item.minPrice)
    );

    if (viableResults.length > 0) {
      return viableResults;
    }
  }

  for (const value of Object.values(node)) {
    const match = findHousingAnywhereResults(value, seen);
    if (match) return match;
  }

  return null;
}

// FUNDA.NL SCRAPER
async function scrapeFunda() {
  try {
    console.log('📍 Scraping Funda.nl...');
    const html = await fetchHtml('https://www.funda.nl/en/zoeken/huur/');

    if (
      html.includes('__akam_recaptcha_validate') ||
      html.includes('Je bent bijna op de pagina die je zoekt')
    ) {
      console.warn('  ! Funda returned a CAPTCHA page; skipping this source for now.');
      return [];
    }

    console.warn('  ! Funda changed structure without exposing a stable feed; skipping this source for now.');
    return [];
  } catch (error) {
    console.error('  ✗ Funda scrape error:', error.message);
    return [];
  }
}

// KAMERNET.NL SCRAPER
async function scrapeKamernet() {
  try {
    console.log('📍 Scraping Kamernet.nl...');
    const html = await fetchHtml('https://kamernet.nl/en/for-rent/apartment-amsterdam');
    const nextData = extractNextData(html);
    const searchResponse = nextData?.props?.pageProps?.targetPageProps?.findListingsResponse;
    const rawListings = [
      ...(searchResponse?.listings || []),
      ...(searchResponse?.topAdListings || [])
    ];

    const listings = uniqueById(
      rawListings
        .filter((item) => item.citySlug === 'amsterdam')
        .map((item) => ({
          id: `kamernet_${item.listingId}`,
          platform: 'Kamernet.nl',
          address: `${item.street}, ${item.city}`,
          rent: extractNumericValue(item.totalRentalPrice) || 0,
          bedrooms: null,
          url: buildKamernetListingUrl(item),
          posted_at: toIsoDate(item.availabilityStartDate)
        }))
        .filter((listing) => listing.rent > 0)
    );

    console.log(`  ✓ Found ${listings.length} listings on Kamernet`);
    return listings;
  } catch (error) {
    console.error('  ✗ Kamernet scrape error:', error.message);
    return [];
  }
}

// MARKTPLAATS.NL SCRAPER
async function scrapeMarktplaats() {
  try {
    console.log('📍 Scraping Marktplaats.nl...');
    const [housesHtml, roomsHtml] = await Promise.all([
      fetchHtml('https://www.marktplaats.nl/l/huizen-en-kamers/huizen-te-huur/f/amsterdam/4548/'),
      fetchHtml('https://www.marktplaats.nl/l/huizen-en-kamers/kamers-te-huur/f/amsterdam/4548/')
    ]);

    const listings = uniqueById([
      ...parseMarktplaatsListings(housesHtml),
      ...parseMarktplaatsListings(roomsHtml)
    ]);

    console.log(`  ✓ Found ${listings.length} listings on Marktplaats`);
    return listings;
  } catch (error) {
    console.error('  ✗ Marktplaats scrape error:', error.message);
    return [];
  }
}

// HOUSING ANYWHERE SCRAPER
async function scrapeHousingAnywhere() {
  try {
    console.log('📍 Scraping HousingAnywhere.com...');
    const html = await fetchHtml('https://housinganywhere.com/s/Amsterdam--Netherlands');
    const initialState = extractWindowJsonParse(html, '__INITIAL_STATE__');
    const rawListings = findHousingAnywhereResults(initialState) || [];

    const listings = uniqueById(
      rawListings
        .filter((item) => item.city === 'Amsterdam')
        .map((item) => ({
          id: `housinganywhere_${item.id || item.entityId || item.unitTypeId}`,
          platform: 'HousingAnywhere',
          address: `${item.street || 'Unknown'}, ${item.city || 'Amsterdam'}`,
          rent: extractNumericValue(item.priceEUR ?? item.minPrice ?? item.price) || 0,
          bedrooms: parseBedroomCount(item.facility_bedroom_count),
          url: buildAbsoluteUrl('https://housinganywhere.com', item.listingPath || item.path || item.unitTypePath),
          posted_at: item.creationDateTS
            ? toIsoDate(item.creationDateTS * 1000)
            : toIsoDate(item.dateFrom)
        }))
        .filter((listing) => listing.rent > 0)
    );

    console.log(`  ✓ Found ${listings.length} listings on HousingAnywhere`);
    return listings;
  } catch (error) {
    console.error('  ✗ HousingAnywhere scrape error:', error.message);
    return [];
  }
}

// WOONPIONIERS SCRAPER
async function scrapeWoonpioniers() {
  console.log('📍 Scraping Woonpioniers.nl...');
  console.warn('  ! Woonpioniers is no longer a rental listings source; skipping.');
  return [];
}

// FILTER LISTINGS BY CRITERIA
function filterListings(listings, criteria = {}) {
  const {
    maxRent1Bed = 1150,
    maxRent2Bed = 2250,
    moveInDate = '2026-07-01'
  } = criteria;

  return listings.filter(listing => {
    // Price filter
    if (listing.bedrooms === 1 || listing.bedrooms === 0) {
      if (listing.rent > maxRent1Bed) return false;
    } else if (listing.bedrooms === 2) {
      if (listing.rent > maxRent2Bed) return false;
    }
    
    // Remove very cheap listings (likely errors or scams)
    if (listing.rent < 300) return false;
    
    return true;
  });
}

// MAIN SCRAPE FUNCTION
async function scrapeAllPlatforms() {
  console.log('🔄 Starting multi-platform scrape...\n');
  
  const [funda, kamernet, marktplaats, housing] = await Promise.all([
    scrapeFunda(),
    scrapeKamernet(),
    scrapeMarktplaats(),
    scrapeHousingAnywhere()
  ]);

  const allListings = [...funda, ...kamernet, ...marktplaats, ...housing];
  const filtered = filterListings(allListings);

  console.log(`\n✅ Scrape complete: ${filtered.length} listings after filtering\n`);
  
  return filtered;
}

module.exports = {
  scrapeAllPlatforms,
  scrapeFunda,
  scrapeKamernet,
  scrapeMarktplaats,
  scrapeHousingAnywhere,
  scrapeWoonpioniers,
  filterListings
};
