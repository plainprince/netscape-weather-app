import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const CACHE_DIR = './cache';
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds

// Ensure cache directory exists
if (!existsSync(CACHE_DIR)) {
  mkdirSync(CACHE_DIR, { recursive: true });
}

/**
 * Get cached data if it exists and is fresh
 * @param {string} key - Cache key
 * @returns {any|null} Cached data or null if not found/expired
 */
export function get(key) {
  const filePath = join(CACHE_DIR, `${sanitizeKey(key)}.json`);
  
  try {
    if (!existsSync(filePath)) {
      return null;
    }
    
    const data = JSON.parse(readFileSync(filePath, 'utf-8'));
    const now = Date.now();
    
    // Check if cache is still valid (< 1 hour old)
    if (now - data.timestamp < CACHE_DURATION) {
      return data.value;
    }
    
    return null;
  } catch (error) {
    console.error('Error reading cache:', error);
    return null;
  }
}

/**
 * Set cache data
 * @param {string} key - Cache key
 * @param {any} value - Value to cache
 */
export function set(key, value) {
  const filePath = join(CACHE_DIR, `${sanitizeKey(key)}.json`);
  
  try {
    const data = {
      timestamp: Date.now(),
      value
    };
    
    writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error writing cache:', error);
  }
}

/**
 * Generate cache key for location weather data
 * @param {string} locationId - Location ID
 * @param {string} type - Type (today/forecast)
 * @returns {string}
 */
export function weatherKey(locationId, type) {
  return `location_${locationId}_${type}`;
}

/**
 * Generate cache key for search results
 * @param {string} query - Search query
 * @returns {string}
 */
export function searchKey(query) {
  return `search_${query}`;
}

/**
 * Sanitize key for use as filename
 * @param {string} key - Cache key
 * @returns {string}
 */
function sanitizeKey(key) {
  return key.replace(/[^a-zA-Z0-9_-]/g, '_');
}

