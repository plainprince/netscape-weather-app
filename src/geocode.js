/**
 * Simple geocoding helpers for map integration
 */

/**
 * Generate search queries for a map bounding box
 * This is a simplified approach - in reality we'd need a proper geocoding service
 * For now, we'll just return some default US zip codes based on rough coordinates
 * 
 * @param {Object} bounds - Map bounds {north, south, east, west}
 * @returns {Array<string>} Array of search queries (zip codes or city names)
 */
export function boundsToSearchQueries(bounds) {
  // This is a very simplified implementation
  // In a real app, you'd use a proper geocoding API or database
  
  const { north, south, east, west } = bounds;
  
  // Calculate center point
  const centerLat = (north + south) / 2;
  const centerLng = (east + west) / 2;
  
  // For demo purposes, return some common zip codes based on rough US regions
  // This is NOT accurate - just for demonstration
  const queries = [];
  
  // Very rough US region detection
  if (centerLat > 45 && centerLng < -110) {
    queries.push('98101'); // Seattle area
  } else if (centerLat > 40 && centerLat < 42 && centerLng > -75 && centerLng < -73) {
    queries.push('10001'); // NYC area
  } else if (centerLat > 33 && centerLat < 35 && centerLng > -119 && centerLng < -117) {
    queries.push('90001'); // LA area
  } else if (centerLat > 41 && centerLat < 43 && centerLng > -88 && centerLng < -87) {
    queries.push('60601'); // Chicago area
  } else {
    // Default fallback
    queries.push('98693'); // Default zip
  }
  
  return queries;
}

/**
 * Get location info for a lat/lng point
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @returns {Object} Location info
 */
export function getLocationInfo(lat, lng) {
  return {
    lat,
    lng,
    searchQuery: boundsToSearchQueries({
      north: lat + 0.1,
      south: lat - 0.1,
      east: lng + 0.1,
      west: lng - 0.1
    })[0]
  };
}

