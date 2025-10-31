#!/usr/bin/env bun
import { parseWeatherText } from './src/parser.js';

console.log('Testing Parser Module...\n');

const sampleText = `6:00 PM Friday
Cloudy, 46 °F with 92% relative humidity (feels like 45 °F).
Wind 5 mph, South South East.

---

7:00 PM Friday
Cloudy, 46 °F with 90% relative humidity (feels like 44 °F).
Wind 5 mph, South South East.

---

8:00 PM Friday
Clear, 42 °F with 87% relative humidity (feels like 40 °F).
Wind 3 mph, South.`;

async function testParsing() {
  console.log('Test 1: Parse Weather Text');
  console.log('---------------------------');
  
  console.log('Input sample text:\n');
  console.log(sampleText);
  console.log('\n');
  
  console.log('Parsing with Ollama (this may take a moment)...\n');
  
  try {
    const results = await parseWeatherText(sampleText);
    
    console.log(`Parsed ${results.length} entries`);
    console.log('\nResults:');
    console.log(JSON.stringify(results, null, 2));
    
    // Validate structure
    let allValid = true;
    for (const entry of results) {
      const hasAllFields = 
        entry.hasOwnProperty('time') &&
        entry.hasOwnProperty('clouds') &&
        entry.hasOwnProperty('temp') &&
        entry.hasOwnProperty('humidity') &&
        entry.hasOwnProperty('felttemp') &&
        entry.hasOwnProperty('wind') &&
        entry.hasOwnProperty('winddir');
      
      if (!hasAllFields) {
        console.log(`✗ Entry missing fields:`, entry);
        allValid = false;
      }
    }
    
    if (allValid && results.length > 0) {
      console.log('\n✓ Parser test passed - all entries have required fields');
    } else if (results.length === 0) {
      console.log('\n✗ Parser returned no results');
    } else {
      console.log('\n✗ Some entries are missing fields');
    }
    
  } catch (error) {
    console.error('✗ Parser test failed:', error.message);
    console.log('\nNote: Make sure Ollama is running and llama3.2:1b model is available');
    console.log('Run: ollama pull llama3.2:1b');
  }
}

async function runTests() {
  await testParsing();
  console.log('\nParser tests completed!');
}

runTests();

