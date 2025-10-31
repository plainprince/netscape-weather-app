import * as cheerio from 'cheerio';

const BASE_URL = 'https://isp.netscape.com';

/**
 * Search for locations by query (zip code or city name)
 * @param {string} query - Search query
 * @returns {Promise<Array<{id: string, name: string}>>}
 */
export async function searchLocation(query) {
  const url = `${BASE_URL}/weather/location?q=${encodeURIComponent(query)}`;
  
  try {
    const response = await fetch(url);
    const html = await response.text();
    const $ = cheerio.load(html);
    
    const places = [];
    
    // Parse the table with found places
    $('table tr').each((i, row) => {
      const $row = $(row);
      const todayLink = $row.find('a[href*="/weather/today/"]').attr('href');
      const locationText = $row.find('td').last().text().trim();
      
      if (todayLink && locationText) {
        const id = todayLink.split('/').pop();
        places.push({
          id,
          name: locationText
        });
      }
    });
    
    return places;
  } catch (error) {
    console.error('Error searching location:', error);
    return [];
  }
}

/**
 * Fetch today's weather for a location
 * @param {string} locationId - Location ID from search results
 * @returns {Promise<string>} Raw text content (HTML stripped)
 */
export async function fetchToday(locationId) {
  const url = `${BASE_URL}/weather/today/${locationId}`;
  
  try {
    const response = await fetch(url);
    const html = await response.text();
    const $ = cheerio.load(html);
    
    // Extract hourly forecast sections - look for div.forecast containers
    const forecasts = [];
    $('div.forecast, div[class*="forecast"]').each((i, elem) => {
      const $elem = $(elem);
      const $h3 = $elem.find('h3');
      const $p = $elem.find('p');
      
      if ($h3.length && $p.length) {
        const time = $h3.text().trim();
        const weatherText = $p.text().trim();
        
        if (time && weatherText) {
          forecasts.push(`${time}\n${weatherText}`);
        }
      }
    });
    
    return forecasts.join('\n---\n');
  } catch (error) {
    console.error('Error fetching today weather:', error);
    return '';
  }
}

/**
 * Fetch forecast for a location
 * @param {string} locationId - Location ID from search results
 * @returns {Promise<string>} Raw text content (HTML stripped)
 */
export async function fetchForecast(locationId) {
  const url = `${BASE_URL}/weather/forecast/${locationId}`;
  
  try {
    const response = await fetch(url);
    const html = await response.text();
    const $ = cheerio.load(html);
    
    // Extract forecast sections - look for div.forecast containers
    const forecasts = [];
    $('div.forecast, div[class*="forecast"]').each((i, elem) => {
      const $elem = $(elem);
      const $h3 = $elem.find('h3');
      const $p = $elem.find('p');
      
      if ($h3.length && $p.length) {
        const time = $h3.text().trim();
        const weatherText = $p.text().trim();
        
        if (time && weatherText) {
          forecasts.push(`${time}\n${weatherText}`);
        }
      }
    });
    
    return forecasts.join('\n---\n');
  } catch (error) {
    console.error('Error fetching forecast:', error);
    return '';
  }
}

