# System Architecture

## Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    User Interfaces                          │
├──────────────────────┬──────────────────────────────────────┤
│   CLI (index.js)     │   Web UI (src/public/)               │
│   - Type-ahead       │   - Map (Leaflet)                    │
│   - Color output     │   - Particle system                  │
│   - Search           │   - Search bar                       │
└──────────────────────┴──────────────────────────────────────┘
           │                        │
           └────────────┬───────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│              Express.js Server (server.js)                  │
│  Endpoints:                                                 │
│    GET /api/search?q={query}                                │
│    GET /api/weather/:id?type=today|forecast                 │
│    GET /api/health                                          │
└─────────────────────────────────────────────────────────────┘
                        │
                        ↓
┌─────────────────────────────────────────────────────────────┐
│                   Core Library (src/)                       │
├────────────────┬──────────────┬──────────────┬──────────────┤
│  scraper.js    │  parser.js   │  cache.js    │ geocode.js   │
│  - Search loc  │  - Ollama AI │  - File cache│  - Lat/lng   │
│  - Fetch today │  - Fallback  │  - 1hr TTL   │  - Helpers   │
│  - Fetch fcst  │  - Validate  │  - Get/Set   │              │
└────────────────┴──────────────┴──────────────┴──────────────┘
         │               │              │
         ↓               ↓              ↓
┌────────────────┐ ┌────────────┐ ┌──────────┐
│   Netscape     │ │  Ollama    │ │  ./cache │
│   Weather      │ │  (local)   │ │  (files) │
│   (HTTP)       │ │  AI Model  │ │          │
└────────────────┘ └────────────┘ └──────────┘
```

## Data Flow - CLI Mode

```
1. User Input
   └─> Type search query

2. Search with Cache
   ├─> Check cache (searchKey)
   ├─> If miss: scraper.searchLocation()
   │   └─> Netscape: /weather/location?q={query}
   └─> Cache results

3. User Selection
   └─> Select location from results

4. Fetch Weather
   ├─> Check cache (weatherKey)
   ├─> If miss: scraper.fetchToday() + fetchForecast()
   │   ├─> Netscape: /weather/today/{id}
   │   └─> Netscape: /weather/forecast/{id}
   └─> Parse HTML with Cheerio

5. AI Parsing
   ├─> parser.parseWeatherText()
   ├─> Send to Ollama (llama3.2:1b)
   ├─> Extract structured data
   └─> Cache results

6. Display
   └─> Format with yoctocolors
       ├─> Temperature (red/yellow/blue)
       ├─> Humidity (cyan/green)
       ├─> Wind (red/yellow/green)
       └─> Clouds (emoji + percentage)
```

## Data Flow - Web Mode

```
1. User searches location
   └─> Frontend: input event
       └─> Debounce 500ms

2. API call: /api/search?q={query}
   └─> Server checks cache
       └─> scraper.searchLocation()
           └─> Returns [{id, name}, ...]

3. User selects location
   └─> API call: /api/weather/{id}

4. Server processes
   ├─> Check cache (weatherKey)
   ├─> If miss:
   │   ├─> scraper.fetchToday()
   │   ├─> parser.parseWeatherText()
   │   └─> cache.set()
   └─> Return JSON: {locationId, type, data: [...]}

5. Frontend renders
   ├─> Update location info panel
   ├─> Create particles based on mode
   │   ├─> Wind: gray particles with trails
   │   ├─> Rain: blue falling particles
   │   ├─> Clouds: cloud-shaped particles
   │   ├─> Temp/Humidity: color overlay
   │   └─> Animate with requestAnimationFrame
   └─> Cache client-side (1hr TTL)
```

## Component Dependencies

```
┌─────────────────────────────────────────────────────────┐
│                    External Services                    │
├─────────────────────────────────────────────────────────┤
│  Netscape Weather        Ollama AI        OpenStreetMap │
│  (isp.netscape.com)      (localhost)      (tiles)       │
└───────────┬─────────────────┬─────────────────┬─────────┘
            │                 │                 │
            ↓                 ↓                 ↓
┌───────────────────────────────────────────────────────┐
│                   npm Packages                        │
├───────────────────────────────────────────────────────┤
│  cheerio (HTML)  ollama (AI)  @inquirer/search (CLI) │
│  express (HTTP)  yoctocolors (Colors)  leaflet (Map) │
└───────────────────────────────────────────────────────┘
            │
            ↓
┌───────────────────────────────────────────────────────┐
│                  Bun Runtime                          │
│  - Fast JavaScript execution                          │
│  - Built-in fetch, file system                        │
│  - ES modules support                                 │
└───────────────────────────────────────────────────────┘
```

## Cache Strategy

```
┌──────────────────────────────────────┐
│           Cache Layer                │
├──────────────────────────────────────┤
│  Location: ./cache/*.json            │
│  Format: {timestamp, value}          │
│  TTL: 1 hour (3,600,000ms)           │
├──────────────────────────────────────┤
│  Keys:                               │
│  - search_{query}                    │
│  - location_{id}_today               │
│  - location_{id}_forecast            │
└──────────────────────────────────────┘
         │
         ↓
┌──────────────────────────────────────┐
│  Benefits:                           │
│  ✓ Reduces API calls                 │
│  ✓ Faster response times             │
│  ✓ Persists across restarts          │
│  ✓ Simple implementation             │
└──────────────────────────────────────┘
```

## Particle System Architecture

```
┌──────────────────────────────────────────────────┐
│              Canvas Layer (z-index: 2)           │
│  - Full screen overlay                           │
│  - Transparent background                        │
│  - No pointer events                             │
└──────────────────────────────────────────────────┘
                    │
                    ↓
┌──────────────────────────────────────────────────┐
│            Particle Manager                      │
├──────────────────────────────────────────────────┤
│  updateParticles()                               │
│  ├─> Create particles based on mode             │
│  │   ├─> Wind: ~(wind_speed * 20) particles     │
│  │   ├─> Clouds: ~(cloud_cover * 30) particles  │
│  │   └─> Rain: ~(humidity - 85) * 10 particles  │
│  └─> Store in particles[] array                 │
└──────────────────────────────────────────────────┘
                    │
                    ↓
┌──────────────────────────────────────────────────┐
│            Animation Loop                        │
├──────────────────────────────────────────────────┤
│  requestAnimationFrame(animate)                  │
│  ├─> Clear canvas                                │
│  ├─> Draw color overlay (temp/humidity modes)   │
│  ├─> For each particle:                         │
│  │   ├─> particle.update(weather)               │
│  │   └─> particle.draw()                        │
│  └─> Repeat                                      │
└──────────────────────────────────────────────────┘
```

## Weather Data Structure

```javascript
// Input: Raw HTML from Netscape
"Cloudy, 46 °F with 92% relative humidity (feels like 45 °F).
Wind 5 mph, South South East."

                    ↓
           [Ollama AI Processing]
                    ↓

// Output: Structured JSON
{
  "time": "6:00 PM Friday",
  "clouds": 1,        // 0.0 - 1.0 (clear to fully cloudy)
  "temp": 46,         // Fahrenheit
  "humidity": 92,     // Percentage (0-100)
  "felttemp": 45,     // Feels like (Fahrenheit)
  "wind": 5,          // Miles per hour
  "winddir": "sse"    // Abbreviated direction
}
```

## Error Handling Flow

```
┌────────────────────────────────────┐
│      Potential Failures            │
├────────────────────────────────────┤
│  1. Network errors                 │
│  2. Netscape service down          │
│  3. Ollama not running             │
│  4. Invalid HTML structure         │
│  5. Parsing failures               │
└────────────────────────────────────┘
         │
         ↓
┌────────────────────────────────────┐
│      Mitigation Strategies         │
├────────────────────────────────────┤
│  1. Try/catch in all async ops    │
│  2. Return empty arrays on error   │
│  3. Fallback regex parser          │
│  4. Cache validation               │
│  5. Console error logging          │
└────────────────────────────────────┘
         │
         ↓
┌────────────────────────────────────┐
│      User Feedback                 │
├────────────────────────────────────┤
│  CLI: Error messages in terminal   │
│  Web: Console logs + empty states  │
│  Tests: Assertion failures         │
└────────────────────────────────────┘
```

## File Organization Philosophy

```
project/
├── Core executables (root)
│   ├── index.js        (CLI entry)
│   ├── server.js       (Web entry)
│   └── test-*.js       (Test suites)
│
├── Library code (src/)
│   ├── *.js            (Reusable modules)
│   └── public/         (Frontend assets)
│
├── Data (cache/)
│   └── *.json          (Cached results)
│
└── Documentation (.md)
    ├── README.md
    ├── USAGE.md
    ├── ARCHITECTURE.md
    └── PROJECT_SUMMARY.md
```

## Performance Characteristics

```
┌────────────────────────────────────────────────┐
│              Operation Times                   │
├────────────────────────────────────────────────┤
│  Location search:        ~500ms (no cache)     │
│  Weather fetch:          ~800ms (no cache)     │
│  Ollama parse (first):   ~3-5s  (model load)   │
│  Ollama parse (cached):  ~500ms (model loaded) │
│  File cache read:        ~1-5ms                │
│  File cache write:       ~5-10ms               │
│  Particle render frame:  ~16ms (60 FPS)        │
└────────────────────────────────────────────────┘
```

## Security Considerations

```
┌────────────────────────────────────────────────┐
│           Security Notes                       │
├────────────────────────────────────────────────┤
│  ✓ No API keys (free service)                  │
│  ✓ No user authentication                      │
│  ✓ No database (file cache only)               │
│  ✓ Local Ollama (no cloud AI)                  │
│  ✓ Static file serving (Express)               │
│  ✗ No Helmet middleware (user preference)      │
│  ⚠ Input sanitization via encodeURIComponent   │
│  ⚠ Cache files in .gitignore                   │
└────────────────────────────────────────────────┘
```

## Scalability Notes

Current implementation is designed for single-user local use:
- File-based cache (not distributed)
- No database
- In-memory particle arrays
- Single process

For production scale:
- Add Redis/Memcached for caching
- Database for weather history
- WebSocket for real-time updates
- CDN for static assets
- Load balancing for API
- Rate limiting per IP

