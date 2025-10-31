#!/usr/bin/env bun
import express from 'express';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { searchLocation, fetchToday, fetchForecast } from './src/scraper.js';
import { parseWeatherText } from './src/parser.js';
import { get, set, searchKey, weatherKey } from './src/cache.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = 3000;

// Serve static files
app.use(express.static(join(__dirname, 'src', 'public')));

// Search locations endpoint
app.get('/api/search', async (req, res) => {
  try {
    const query = req.query.q;
    
    if (!query) {
      return res.json({ error: 'Query parameter required' });
    }
    
    // Check cache
    const cacheKey = searchKey(query);
    let places = get(cacheKey);
    
    if (!places) {
      places = await searchLocation(query);
      set(cacheKey, places);
    }
    
    res.json({ places });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get weather for a location
app.get('/api/weather/:locationId', async (req, res) => {
  try {
    const { locationId } = req.params;
    const type = req.query.type || 'today'; // 'today' or 'forecast'
    
    // Check cache
    const cacheKey = weatherKey(locationId, type);
    let weatherData = get(cacheKey);
    
    if (!weatherData) {
      // Fetch from Netscape
      let rawText;
      if (type === 'today') {
        rawText = await fetchToday(locationId);
      } else {
        rawText = await fetchForecast(locationId);
      }
      
      // Parse with Ollama
      weatherData = await parseWeatherText(rawText);
      
      // Cache result
      set(cacheKey, weatherData);
    }
    
    res.json({ 
      locationId,
      type,
      data: weatherData 
    });
  } catch (error) {
    console.error('Weather fetch error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`Weather server running at http://localhost:${PORT}`);
  console.log(`API endpoints:`);
  console.log(`  GET /api/search?q=<query>`);
  console.log(`  GET /api/weather/:locationId?type=today|forecast`);
  console.log(`  GET /api/health`);
});

