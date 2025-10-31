# Quick Start Guide

## Prerequisites

1. Make sure Ollama is running:
```bash
ollama serve
```

2. Ensure llama3.2:1b model is available:
```bash
ollama pull llama3.2:1b
```

## Running the CLI

```bash
bun run cli
```

This will start an interactive terminal interface where you can:
1. Type to search for locations (city name or zip code)
2. Select a location from the search results
3. View today's weather and forecast in a beautifully formatted output

Example search queries:
- `98693` (zip code)
- `Seattle`
- `New York`
- `London`

## Running the Web Server

```bash
bun run server
```

Then open your browser to: http://localhost:3000

### Web Interface Features

**Search**: Use the search box in the top-left to find and load weather for any location

**Display Modes** (buttons in top-right):
- **Temperature**: Shows a red-blue gradient overlay where red = hot (40°C), blue = cold (-5°C)
- **Felt Temp**: Same as temperature but uses "feels like" values
- **Humidity**: Blue-red gradient where blue = dry (0%), red = humid (100%)
- **Wind**: Animated particles with trails showing wind speed and direction
- **Clouds**: Cloud-shaped particles showing cloud coverage

**Map Controls**:
- Zoom in/out to navigate
- Drag to move around
- Click search results to load weather data for that location

**Caching**:
- Weather data is cached for 1 hour
- Search results are also cached
- Cache persists across restarts (file-based)

## Running Tests

Test each component individually:

```bash
# Test caching system
bun run test-cache.js

# Test web scraping
bun run test-scraper.js

# Test AI parsing (requires Ollama)
bun run test-parser.js
```

## Troubleshooting

### CLI Search Not Working
- Check internet connection
- Verify Netscape website is accessible: https://isp.netscape.com/weather/

### Parser Errors
- Make sure Ollama is running: `ollama serve`
- Verify model is installed: `ollama list | grep llama3.2:1b`
- If not installed: `ollama pull llama3.2:1b`

### Web Server Issues
- Make sure port 3000 is not already in use
- Check browser console for JavaScript errors
- Clear cache directory if data seems stale: `rm -rf cache/*`

### Particle Animation Not Showing
- Make sure you've searched for a location first
- Try switching between different display modes
- Check that JavaScript is enabled in your browser

## Performance Tips

- The first request to Ollama may be slow (model loading)
- Subsequent requests are much faster
- Use cached data when possible (1 hour TTL)
- For better particle performance, use Chrome/Edge (better Canvas performance)

## Cache Management

Cache files are stored in `./cache/` directory:
- Each location's weather is cached separately
- Search results are also cached
- Cache files expire after 1 hour
- To clear all cache: `rm -rf cache/*`

## Data Format

The app parses weather text into this JSON structure:
```json
{
  "time": "6:00 PM Friday",
  "clouds": 1,        // 0 = clear, 1 = fully cloudy
  "temp": 46,         // Fahrenheit
  "humidity": 92,     // Percentage
  "felttemp": 45,     // Feels like (Fahrenheit)
  "wind": 5,          // mph
  "winddir": "sse"    // Direction abbreviation
}
```

Wind direction abbreviations:
- `n`, `s`, `e`, `w` (cardinal)
- `ne`, `nw`, `se`, `sw` (ordinal)
- `nnw`, `nne`, `ene`, `ese`, `sse`, `ssw`, `wsw`, `wnw` (secondary intercardinal)

