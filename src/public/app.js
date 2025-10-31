// Map initialization
const map = L.map('map').setView([47.6062, -122.3321], 10); // Default to Seattle

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors',
  maxZoom: 19
}).addTo(map);

// Canvas setup
const canvas = document.getElementById('particles');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// State
let displayMode = 'temp'; // temp, felt, humidity, wind, clouds
let currentWeather = null;
let particles = [];
let lastFetchTime = {};
const FETCH_COOLDOWN = 60 * 60 * 1000; // 1 hour

// Control buttons
const buttons = {
  temp: document.getElementById('btn-temp'),
  felt: document.getElementById('btn-felt'),
  humidity: document.getElementById('btn-humidity'),
  wind: document.getElementById('btn-wind'),
  clouds: document.getElementById('btn-clouds')
};

Object.keys(buttons).forEach(mode => {
  buttons[mode].addEventListener('click', () => {
    displayMode = mode;
    Object.values(buttons).forEach(btn => btn.classList.remove('active'));
    buttons[mode].classList.add('active');
    updateParticles();
  });
});

// Search functionality
const searchInput = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');
let searchTimeout;

searchInput.addEventListener('input', (e) => {
  const query = e.target.value.trim();
  
  clearTimeout(searchTimeout);
  
  if (query.length < 2) {
    searchResults.classList.remove('active');
    return;
  }
  
  searchTimeout = setTimeout(async () => {
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const data = await response.json();
      
      if (data.places && data.places.length > 0) {
        displaySearchResults(data.places);
      } else {
        searchResults.innerHTML = '<div class="search-result-item">No results found</div>';
        searchResults.classList.add('active');
      }
    } catch (error) {
      console.error('Search error:', error);
    }
  }, 500);
});

function displaySearchResults(places) {
  searchResults.innerHTML = '';
  
  places.forEach(place => {
    const div = document.createElement('div');
    div.className = 'search-result-item';
    div.textContent = place.name;
    div.addEventListener('click', () => {
      loadWeatherForLocation(place.id, place.name);
      searchInput.value = '';
      searchResults.classList.remove('active');
    });
    searchResults.appendChild(div);
  });
  
  searchResults.classList.add('active');
}

// Load weather for a specific location
async function loadWeatherForLocation(locationId, locationName) {
  const cacheKey = `weather_${locationId}`;
  const now = Date.now();
  
  if (lastFetchTime[cacheKey] && (now - lastFetchTime[cacheKey]) < FETCH_COOLDOWN) {
    console.log('Using cached data for', locationName);
    return;
  }
  
  try {
    const response = await fetch(`/api/weather/${locationId}?type=today`);
    const data = await response.json();
    
    if (data.data && data.data.length > 0) {
      currentWeather = data.data[0]; // Use first entry
      lastFetchTime[cacheKey] = now;
      
      document.getElementById('location-info').innerHTML = `
        <strong>${locationName}</strong><br>
        ${formatWeatherInfo(currentWeather)}
      `;
      
      updateParticles();
    }
  } catch (error) {
    console.error('Error loading weather:', error);
  }
}

function formatWeatherInfo(weather) {
  return `
    Temp: ${weather.temp}°F (feels ${weather.felttemp}°F)<br>
    Humidity: ${weather.humidity}%<br>
    Wind: ${weather.wind} mph ${weather.winddir.toUpperCase()}<br>
    Clouds: ${Math.round(weather.clouds * 100)}%
  `;
}

// Map zoom handling
map.on('zoomend', () => {
  const zoom = map.getZoom();
  
  if (zoom >= 11) {
    // High zoom - could fetch weather for visible area
    // For now, just show a message
    if (!currentWeather) {
      document.getElementById('location-info').textContent = 
        'Use search to load weather data for a location';
    }
  } else {
    if (!currentWeather) {
      document.getElementById('location-info').textContent = 
        'Zoom in to see weather data';
    }
  }
});

// Particle system
class Particle {
  constructor(type) {
    this.type = type;
    this.reset();
  }
  
  reset() {
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * canvas.height;
    this.vx = 0;
    this.vy = 0;
    this.life = 1;
    this.trail = [];
  }
  
  update(weather) {
    if (!weather) return;
    
    switch (this.type) {
      case 'wind':
        this.updateWind(weather);
        break;
      case 'rain':
        this.updateRain(weather);
        break;
      case 'cloud':
        this.updateCloud(weather);
        break;
    }
    
    // Update position
    this.x += this.vx;
    this.y += this.vy;
    
    // Wrap around screen
    if (this.x < 0) this.x = canvas.width;
    if (this.x > canvas.width) this.x = 0;
    if (this.y < 0) this.y = canvas.height;
    if (this.y > canvas.height) this.y = 0;
    
    // Update trail for wind
    if (this.type === 'wind') {
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 10) this.trail.shift();
    }
  }
  
  updateWind(weather) {
    const speed = weather.wind / 10;
    const angle = windDirToAngle(weather.winddir);
    
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }
  
  updateRain(weather) {
    // Rain falls down and slightly left
    this.vx = -0.5;
    this.vy = 5;
  }
  
  updateCloud(weather) {
    // Clouds drift slowly
    this.vx = 0.3;
    this.vy = 0.1;
  }
  
  draw() {
    if (this.type === 'wind') {
      this.drawWind();
    } else if (this.type === 'rain') {
      this.drawRain();
    } else if (this.type === 'cloud') {
      this.drawCloud();
    }
  }
  
  drawWind() {
    // Draw trail
    for (let i = 0; i < this.trail.length; i++) {
      const point = this.trail[i];
      const alpha = i / this.trail.length * 0.3;
      ctx.fillStyle = `rgba(128, 128, 128, ${alpha})`;
      ctx.fillRect(point.x, point.y, 2, 2);
    }
    
    // Draw particle
    ctx.fillStyle = 'rgba(128, 128, 128, 0.5)';
    ctx.fillRect(this.x, this.y, 3, 3);
  }
  
  drawRain() {
    ctx.strokeStyle = 'rgba(100, 150, 255, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x + this.vx * 2, this.y + this.vy * 2);
    ctx.stroke();
  }
  
  drawCloud() {
    // Simple cloud shape
    ctx.fillStyle = 'rgba(200, 200, 200, 0.3)';
    ctx.beginPath();
    ctx.arc(this.x, this.y, 20, 0, Math.PI * 2);
    ctx.arc(this.x + 15, this.y - 5, 15, 0, Math.PI * 2);
    ctx.arc(this.x + 30, this.y, 20, 0, Math.PI * 2);
    ctx.fill();
  }
}

function windDirToAngle(dir) {
  const directions = {
    'n': -Math.PI / 2,
    'nne': -Math.PI / 3,
    'ne': -Math.PI / 4,
    'ene': -Math.PI / 6,
    'e': 0,
    'ese': Math.PI / 6,
    'se': Math.PI / 4,
    'sse': Math.PI / 3,
    's': Math.PI / 2,
    'ssw': 2 * Math.PI / 3,
    'sw': 3 * Math.PI / 4,
    'wsw': 5 * Math.PI / 6,
    'w': Math.PI,
    'wnw': -5 * Math.PI / 6,
    'nw': -3 * Math.PI / 4,
    'nnw': -2 * Math.PI / 3
  };
  
  return directions[dir.toLowerCase()] || 0;
}

function updateParticles() {
  if (!currentWeather) return;
  
  particles = [];
  
  // Create particles based on display mode
  if (displayMode === 'wind') {
    const count = Math.min(Math.floor(currentWeather.wind * 20), 500);
    for (let i = 0; i < count; i++) {
      particles.push(new Particle('wind'));
    }
  } else if (displayMode === 'clouds') {
    const count = Math.floor(currentWeather.clouds * 30);
    for (let i = 0; i < count; i++) {
      particles.push(new Particle('cloud'));
    }
  }
  
  // Add rain particles if there's high humidity (simplified)
  if (currentWeather.humidity > 85) {
    const rainCount = Math.floor((currentWeather.humidity - 85) * 10);
    for (let i = 0; i < rainCount; i++) {
      particles.push(new Particle('rain'));
    }
  }
}

function drawColorOverlay() {
  if (!currentWeather) return;
  
  let value, min, max, color;
  
  switch (displayMode) {
    case 'temp':
      value = (currentWeather.temp - 32) * 5/9; // Convert to Celsius
      min = -5;
      max = 40;
      break;
    case 'felt':
      value = (currentWeather.felttemp - 32) * 5/9;
      min = -5;
      max = 40;
      break;
    case 'humidity':
      value = currentWeather.humidity;
      min = 0;
      max = 100;
      break;
    default:
      return;
  }
  
  // Normalize value to 0-1
  const normalized = Math.max(0, Math.min(1, (value - min) / (max - min)));
  
  if (displayMode === 'humidity') {
    // Blue to red for humidity
    color = `rgba(${Math.floor(normalized * 255)}, 0, ${Math.floor((1 - normalized) * 255)}, 0.2)`;
  } else {
    // Blue to red for temperature
    color = `rgba(${Math.floor(normalized * 255)}, 0, ${Math.floor((1 - normalized) * 255)}, 0.3)`;
  }
  
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// Animation loop
function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Draw color overlay for temp/humidity modes
  if (['temp', 'felt', 'humidity'].includes(displayMode)) {
    drawColorOverlay();
  }
  
  // Update and draw particles
  for (const particle of particles) {
    particle.update(currentWeather);
    particle.draw();
  }
  
  requestAnimationFrame(animate);
}

animate();

// Close search results when clicking outside
document.addEventListener('click', (e) => {
  if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) {
    searchResults.classList.remove('active');
  }
});

