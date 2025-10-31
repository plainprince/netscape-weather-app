import { Ollama } from 'ollama';

const ollama = new Ollama();
const MODEL = 'llama3.2:1b';

/**
 * Parse weather text using Ollama AI
 * @param {string} rawText - Raw weather text from scraper
 * @returns {Promise<Array<Object>>} Array of parsed weather objects
 */
export async function parseWeatherText(rawText) {
  if (!rawText || rawText.trim().length === 0) {
    return [];
  }
  
  const prompt = `Parse this weather text into JSON. For each time entry, extract: clouds (0=clear to 1=fully cloudy, use condition like "Clear"=0, "Partly Cloudy"=0.5, "Cloudy"=1), temp (°F as number), humidity (% as number), felttemp (feels like °F as number), wind (mph as number), winddir (abbreviated direction like 'sse', 'n', 'sw' - use lowercase).

Return ONLY a JSON array with objects in this exact format: [{"time":"6:00 PM Friday","clouds":1,"temp":46,"humidity":92,"felttemp":45,"wind":5,"winddir":"sse"}]

Weather text:
${rawText}

JSON array:`;

  try {
    const response = await ollama.generate({
      model: MODEL,
      prompt: prompt,
      stream: false,
      options: {
        temperature: 0.1,
        num_predict: 2000
      }
    });
    
    let jsonText = response.response.trim();
    
    // Try to extract JSON array from response
    const jsonMatch = jsonText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      jsonText = jsonMatch[0];
    }
    
    const parsed = JSON.parse(jsonText);
    
    // Validate and clean up the parsed data
    if (Array.isArray(parsed)) {
      return parsed.map(entry => ({
        time: entry.time || '',
        clouds: parseFloat(entry.clouds) || 0,
        temp: parseFloat(entry.temp) || 0,
        humidity: parseFloat(entry.humidity) || 0,
        felttemp: parseFloat(entry.felttemp) || 0,
        wind: parseFloat(entry.wind) || 0,
        winddir: (entry.winddir || '').toLowerCase()
      }));
    }
    
    return [];
  } catch (error) {
    console.error('Error parsing weather text with Ollama:', error);
    // Fallback: try basic regex parsing
    return fallbackParse(rawText);
  }
}

/**
 * Fallback parser using regex when Ollama fails
 * @param {string} rawText - Raw weather text
 * @returns {Array<Object>}
 */
function fallbackParse(rawText) {
  const entries = rawText.split('---').map(s => s.trim()).filter(Boolean);
  const results = [];
  
  for (const entry of entries) {
    const lines = entry.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;
    
    const time = lines[0];
    const text = lines.slice(1).join(' ');
    
    // Extract data using regex
    const tempMatch = text.match(/(\d+)\s*°F/);
    const humidityMatch = text.match(/(\d+)%\s*relative humidity/);
    const feelsMatch = text.match(/feels like\s*(\d+)\s*°F/);
    const windMatch = text.match(/Wind\s*(\d+)\s*mph/);
    const windDirMatch = text.match(/mph,\s*([A-Za-z\s]+)/);
    
    // Determine cloud cover
    let clouds = 0.5;
    if (text.match(/clear/i)) clouds = 0;
    else if (text.match(/partly cloudy/i)) clouds = 0.5;
    else if (text.match(/cloudy/i)) clouds = 1;
    
    results.push({
      time,
      clouds,
      temp: tempMatch ? parseFloat(tempMatch[1]) : 0,
      humidity: humidityMatch ? parseFloat(humidityMatch[1]) : 0,
      felttemp: feelsMatch ? parseFloat(feelsMatch[1]) : 0,
      wind: windMatch ? parseFloat(windMatch[1]) : 0,
      winddir: windDirMatch ? parseWindDirection(windDirMatch[1]) : ''
    });
  }
  
  return results;
}

/**
 * Parse wind direction to abbreviated form
 * @param {string} dir - Full direction name
 * @returns {string}
 */
function parseWindDirection(dir) {
  const normalized = dir.trim().toLowerCase();
  const map = {
    'north': 'n',
    'south': 's',
    'east': 'e',
    'west': 'w',
    'north east': 'ne',
    'north west': 'nw',
    'south east': 'se',
    'south west': 'sw',
    'north north east': 'nne',
    'east north east': 'ene',
    'east south east': 'ese',
    'south south east': 'sse',
    'south south west': 'ssw',
    'west south west': 'wsw',
    'west north west': 'wnw',
    'north north west': 'nnw'
  };
  
  return map[normalized] || normalized.split(' ').map(w => w[0]).join('');
}

