#!/usr/bin/env bun
import Enquirer from 'enquirer';
const { Input, Select } = Enquirer;
import { red, green, blue, cyan, yellow, magenta } from 'yoctocolors';
import { searchLocation, fetchToday, fetchForecast } from './src/scraper.js';
import { parseWeatherText } from './src/parser.js';
import { get, set, searchKey, weatherKey } from './src/cache.js';

// Cache for search results to avoid spamming the endpoint
let lastSearchTime = 0;
const SEARCH_DEBOUNCE = 500; // 500ms

async function searchWithCache(query) {
  if (!query || query.trim().length === 0) {
    return [];
  }
  
  // Check cache first
  const cacheKey = searchKey(query);
  const cached = get(cacheKey);
  if (cached) {
    return cached;
  }
  
  // Debounce to avoid spamming
  const now = Date.now();
  if (now - lastSearchTime < SEARCH_DEBOUNCE) {
    await new Promise(resolve => setTimeout(resolve, SEARCH_DEBOUNCE));
  }
  lastSearchTime = Date.now();
  
  // Search
  const results = await searchLocation(query);
  
  // Cache results
  set(cacheKey, results);
  
  return results;
}

async function main() {
  console.log(cyan('Netscape Weather CLI'));
  console.log(blue('='.repeat(50)));
  console.log();
  
  try {
    // Search for location using Input
    const searchPrompt = new Input({
      message: 'Search for a location (city or zip code)',
      initial: '98693'
    });
    
    const searchQuery = await searchPrompt.run();
    
    console.log();
    console.log(yellow('Searching...'));
    
    // Get places for the search query
    const places = await searchWithCache(searchQuery);
    
    if (places.length === 0) {
      console.log(red('No locations found'));
      return;
    }
    
    let locationId;
    
    if (places.length === 1) {
      console.log(green(`Selected: ${places[0].name}`));
      locationId = places[0].id;
    } else {
      // Multiple results, let user select
      console.log(green(`Found ${places.length} location(s)\n`));
      
      const selectPrompt = new Select({
        message: 'Select a location',
        choices: places.map(place => place.name)
      });
      
      const selectedName = await selectPrompt.run();
      locationId = places.find(p => p.name === selectedName)?.id;
    }
    
    // Ask user what they want to see
    console.log();
    const typePrompt = new Select({
      message: 'What would you like to see?',
      choices: ['Today', 'Forecast', 'Both']
    });
    
    const weatherType = await typePrompt.run();
    
    console.log();
    console.log(green('Fetching weather data...'));
    console.log();
    
    const showToday = weatherType === 'Today' || weatherType === 'Both';
    const showForecast = weatherType === 'Forecast' || weatherType === 'Both';
    
    let todayData, forecastText;
    
    // Fetch today's weather if needed
    if (showToday) {
      todayData = get(weatherKey(locationId, 'today'));
      if (!todayData) {
        console.log(yellow('Fetching today\'s weather...'));
        const todayText = await fetchToday(locationId);
        todayData = await parseWeatherText(todayText);
        set(weatherKey(locationId, 'today'), todayData);
      }
    }
    
    // Fetch forecast if needed (just raw text, no parsing)
    if (showForecast) {
      forecastText = get(weatherKey(locationId, 'forecast'));
      if (!forecastText) {
        console.log(yellow('Fetching forecast...'));
        forecastText = await fetchForecast(locationId);
        set(weatherKey(locationId, 'forecast'), forecastText);
      }
    }
    
    // Display today's weather if requested
    if (showToday) {
      console.log();
      console.log(cyan('='.repeat(50)));
      console.log(cyan('TODAY\'S WEATHER'));
      console.log(cyan('='.repeat(50)));
      console.log();
      
      displayWeather(todayData);
    }
    
    // Display forecast if requested (just raw text)
    if (showForecast && forecastText) {
      console.log();
      console.log(cyan('='.repeat(50)));
      console.log(cyan('FORECAST'));
      console.log(cyan('='.repeat(50)));
      console.log();
      
      displayForecastText(forecastText);
    }
    
  } catch (error) {
    if (error.message.includes('User force closed')) {
      console.log(yellow('\nSearch cancelled.'));
      process.exit(0);
    }
    console.error(red('Error:'), error.message);
    process.exit(1);
  }
}

/**
 * Convert Fahrenheit to Celsius
 * @param {number} f - Temperature in Fahrenheit
 * @returns {number} Temperature in Celsius
 */
function fahrenheitToCelsius(f) {
  return Math.round((f - 32) * 5 / 9);
}

function displayWeather(weatherData) {
  if (!weatherData || weatherData.length === 0) {
    console.log(red('No weather data available.'));
    return;
  }
  
  for (const entry of weatherData) {
    console.log(magenta(entry.time));
    console.log('─'.repeat(40));
    
    // Temperature with color (converted to Celsius)
    const tempC = fahrenheitToCelsius(entry.temp);
    const feltTempC = fahrenheitToCelsius(entry.felttemp);
    const tempColor = tempC > 21 ? red : tempC > 10 ? yellow : blue;
    console.log(`  ${tempColor('Temperature:')} ${tempColor(tempC + '°C')} (feels like ${feltTempC}°C)`);
    
    // Humidity
    const humidityColor = entry.humidity > 80 ? cyan : green;
    console.log(`  ${humidityColor('Humidity:')} ${humidityColor(entry.humidity + '%')}`);
    
    // Wind
    const windColor = entry.wind > 15 ? red : entry.wind > 8 ? yellow : green;
    console.log(`  ${windColor('Wind:')} ${windColor(entry.wind + ' mph')} ${entry.winddir.toUpperCase()}`);
    
    // Cloud cover
    const cloudPercent = Math.round(entry.clouds * 100);
    console.log(`  Clouds: ${cloudPercent}%`);
    
    console.log();
  }
}

/**
 * Display forecast as raw text
 * @param {string} forecastText - Raw forecast text
 */
function displayForecastText(forecastText) {
  if (!forecastText || forecastText.trim().length === 0) {
    console.log(red('No forecast data available.'));
    return;
  }
  
  // Convert Fahrenheit to Celsius in the text
  const convertedText = forecastText.replace(/(\d+)\s*°F/g, (match, temp) => {
    const celsius = fahrenheitToCelsius(parseInt(temp));
    return `${celsius}°C`;
  });
  
  // Split by separator and display
  const sections = convertedText.split('---').map(s => s.trim()).filter(Boolean);
  
  for (const section of sections) {
    const lines = section.split('\n');
    if (lines.length > 0) {
      console.log(magenta(lines[0])); // First line is the time/date
      console.log('─'.repeat(40));
      
      // Display the rest of the text
      for (let i = 1; i < lines.length; i++) {
        console.log(lines[i]);
      }
      
      console.log();
    }
  }
}

main();

