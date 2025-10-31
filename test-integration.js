#!/usr/bin/env bun
import { searchLocation, fetchToday } from './src/scraper.js';
import { parseWeatherText } from './src/parser.js';
import { get, set, weatherKey } from './src/cache.js';

console.log('Running Integration Test...\n');
console.log('='.repeat(50));

async function runIntegrationTest() {
  try {
    // Step 1: Search for a location
    console.log('\nStep 1: Searching for location "Seattle"...');
    const places = await searchLocation('Seattle');
    
    if (places.length === 0) {
      console.log('✗ No places found');
      return;
    }
    
    console.log(`✓ Found ${places.length} place(s)`);
    const location = places[0];
    console.log(`  Using: ${location.name} (ID: ${location.id})`);
    
    // Step 2: Fetch weather data
    console.log('\nStep 2: Fetching today\'s weather...');
    const rawText = await fetchToday(location.id);
    
    if (!rawText || rawText.length === 0) {
      console.log('✗ No weather data fetched');
      return;
    }
    
    console.log(`✓ Fetched ${rawText.length} characters of data`);
    console.log('  Sample:');
    console.log('  ' + rawText.substring(0, 100).replace(/\n/g, '\n  '));
    
    // Step 3: Parse with AI
    console.log('\nStep 3: Parsing with Ollama AI...');
    const parsed = await parseWeatherText(rawText);
    
    if (!parsed || parsed.length === 0) {
      console.log('✗ Failed to parse weather data');
      return;
    }
    
    console.log(`✓ Parsed ${parsed.length} weather entries`);
    console.log('\n  First entry:');
    console.log('  ' + JSON.stringify(parsed[0], null, 2).replace(/\n/g, '\n  '));
    
    // Step 4: Test caching
    console.log('\nStep 4: Testing cache...');
    const cacheKey = weatherKey(location.id, 'today');
    set(cacheKey, parsed);
    
    const cached = get(cacheKey);
    if (cached && cached.length === parsed.length) {
      console.log('✓ Cache working correctly');
    } else {
      console.log('✗ Cache test failed');
      return;
    }
    
    // Summary
    console.log('\n' + '='.repeat(50));
    console.log('Integration Test Result: SUCCESS');
    console.log('='.repeat(50));
    console.log('\nAll components working together:');
    console.log('  ✓ Web scraping');
    console.log('  ✓ AI parsing');
    console.log('  ✓ File caching');
    console.log('\nThe app is ready to use!');
    console.log('\nTry it out:');
    console.log('  CLI:    bun run cli');
    console.log('  Web:    bun run server');
    
  } catch (error) {
    console.error('\n✗ Integration test failed:', error.message);
    console.log('\nMake sure:');
    console.log('  - Internet connection is available');
    console.log('  - Ollama is running (ollama serve)');
    console.log('  - llama3.2:1b model is installed (ollama pull llama3.2:1b)');
  }
}

runIntegrationTest();

