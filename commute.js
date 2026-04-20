const axios = require('axios');

// Target location: Amsterdam Science Park
const TARGET_LOCATION = {
  address: 'Enge Park 341, 1098 XG Amsterdam',
  lat: 52.3562,
  lng: 4.9477
};

// Max commute time in minutes
const MAX_COMMUTE_MINUTES = 22;

// Mock geocoding (replace with Google Maps API when you have a key)
async function geocodeAddress(address) {
  try {
    // For now, return mock coordinates
    // In production: use Google Maps Geocoding API
    
    // Simple mock: add some variation based on address hash
    const hash = address.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    
    const lat = 52.3 + (Math.abs(hash) % 100) / 1000;
    const lng = 4.8 + (Math.abs(hash) % 100) / 1000;
    
    return { lat, lng, address };
  } catch (error) {
    console.error('Geocoding error:', error.message);
    return null;
  }
}

// Calculate distance between two points (Haversine formula)
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // distance in km
}

// Estimate bike commute time (rough estimate: 0.25 km/min = 15 km/h)
function estimateBikeTime(distanceKm) {
  // Average bike speed in Amsterdam: 15-18 km/h
  // Add buffer for traffic, stops, etc.
  const baseSpeed = 15; // km/h
  const timeMinutes = (distanceKm / baseSpeed) * 60;
  return Math.ceil(timeMinutes);
}

// Main function to calculate commute for a listing
async function calculateCommute(address) {
  try {
    const listing = await geocodeAddress(address);
    
    if (!listing) {
      return { commute_time: null, distance_km: null, viable: false };
    }

    const distanceKm = calculateDistance(
      listing.lat,
      listing.lng,
      TARGET_LOCATION.lat,
      TARGET_LOCATION.lng
    );

    const commuteMinutes = estimateBikeTime(distanceKm);
    const viable = commuteMinutes <= MAX_COMMUTE_MINUTES;

    return {
      commute_time: commuteMinutes,
      distance_km: parseFloat(distanceKm.toFixed(2)),
      viable,
      from_address: address,
      to_address: TARGET_LOCATION.address
    };
  } catch (error) {
    console.error('Commute calculation error:', error.message);
    return { commute_time: null, distance_km: null, viable: false };
  }
}

// Batch calculate commutes for multiple listings
async function calculateCommutes(listings) {
  console.log('🚴 Calculating commute times...');
  
  const results = await Promise.all(
    listings.map(async (listing) => {
      const commute = await calculateCommute(listing.address);
      return {
        ...listing,
        ...commute
      };
    })
  );

  // Filter only viable commutes
  const viable = results.filter(r => r.viable);
  console.log(`  ✓ ${viable.length}/${listings.length} listings within ${MAX_COMMUTE_MINUTES}min commute`);
  
  return results;
}

module.exports = {
  calculateCommute,
  calculateCommutes,
  geocodeAddress,
  calculateDistance,
  estimateBikeTime,
  TARGET_LOCATION,
  MAX_COMMUTE_MINUTES
};
