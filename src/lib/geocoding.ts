// Geocoding service using Nominatim (OpenStreetMap) - Free, no API key required

interface GeocodingResult {
  lat: number;
  lon: number;
  display_name: string;
}

interface RouteEstimation {
  distance: string;
  duration: string;
  distanceKm: number;
  durationMinutes: number;
}

// Cache for geocoding results to reduce API calls
const geocodingCache: Map<string, [number, number]> = new Map();

// Known university/city coordinates as fallback
const knownLocations: Record<string, [number, number]> = {
  "MIT": [42.3601, -71.0942],
  "Harvard": [42.3770, -71.1167],
  "Stanford": [37.4275, -122.1697],
  "UCLA": [34.0689, -118.4452],
  "Berkeley": [37.8719, -122.2585],
  "NYU": [40.7291, -73.9965],
  "Boston": [42.3601, -71.0589],
  "New York": [40.7128, -74.0060],
  "Los Angeles": [34.0522, -118.2437],
  "San Francisco": [37.7749, -122.4194],
  "Cambridge": [42.3736, -71.1097],
  "Palo Alto": [37.4419, -122.1430],
  "Chicago": [41.8781, -87.6298],
  "Philadelphia": [39.9526, -75.1652],
  "Washington DC": [38.9072, -77.0369],
  "Seattle": [47.6062, -122.3321],
  "Austin": [30.2672, -97.7431],
  "Denver": [39.7392, -104.9903],
  "Atlanta": [33.7490, -84.3880],
  "Miami": [25.7617, -80.1918],
};

export async function geocodeLocation(location: string): Promise<[number, number] | null> {
  // Check cache first
  const cacheKey = location.toLowerCase().trim();
  if (geocodingCache.has(cacheKey)) {
    return geocodingCache.get(cacheKey)!;
  }

  // Check known locations
  for (const [key, coords] of Object.entries(knownLocations)) {
    if (cacheKey.includes(key.toLowerCase()) || key.toLowerCase().includes(cacheKey)) {
      geocodingCache.set(cacheKey, coords);
      return coords;
    }
  }

  // Call Nominatim API
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location)}&limit=1`,
      {
        headers: {
          'User-Agent': 'CollegeCarpool/1.0'
        }
      }
    );

    if (!response.ok) {
      console.error('Geocoding API error:', response.status);
      return null;
    }

    const data: GeocodingResult[] = await response.json();
    
    if (data.length > 0) {
      const coords: [number, number] = [parseFloat(data[0].lat.toString()), parseFloat(data[0].lon.toString())];
      geocodingCache.set(cacheKey, coords);
      return coords;
    }

    return null;
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

// Calculate distance using Haversine formula
function calculateHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Estimate travel time based on distance (assuming average 80 km/h for highways)
function estimateTravelTime(distanceKm: number): number {
  const averageSpeedKmH = 80;
  return Math.round(distanceKm / averageSpeedKmH * 60);
}

export async function calculateRouteEstimation(
  origin: string,
  destination: string
): Promise<RouteEstimation | null> {
  const originCoords = await geocodeLocation(origin);
  const destCoords = await geocodeLocation(destination);

  if (!originCoords || !destCoords) {
    return null;
  }

  const distanceKm = calculateHaversineDistance(
    originCoords[0], originCoords[1],
    destCoords[0], destCoords[1]
  );

  // Add ~20% for road distance (roads aren't straight lines)
  const roadDistanceKm = distanceKm * 1.2;
  const durationMinutes = estimateTravelTime(roadDistanceKm);

  return {
    distance: roadDistanceKm < 1 
      ? `${Math.round(roadDistanceKm * 1000)} m` 
      : `${Math.round(roadDistanceKm)} km`,
    duration: durationMinutes < 60 
      ? `${durationMinutes} min` 
      : `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}min`,
    distanceKm: roadDistanceKm,
    durationMinutes,
  };
}

export function getKnownCoordinates(location: string): [number, number] | null {
  const lowerLocation = location.toLowerCase();
  for (const [key, coords] of Object.entries(knownLocations)) {
    if (lowerLocation.includes(key.toLowerCase()) || key.toLowerCase().includes(lowerLocation)) {
      return coords;
    }
  }
  return null;
}
