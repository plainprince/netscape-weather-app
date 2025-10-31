#!/usr/bin/env bun
import { searchLocation, fetchToday, fetchForecast } from './src/scraper.js';

console.log('Testing Scraper Module...\n');

async function testSearch() {
  console.log('Test 1: Search Location');
  console.log('------------------------');
  
  const results = await searchLocation('98693');
  
  console.log('Query: 98693');
  console.log(`Results found: ${results.length}`);
  
  if (results.length > 0) {
    console.log('First result:', results[0]);
    console.log('✓ Search test passed\n');
    return results[0].id;
  } else {
    console.log('✗ No results found\n');
    return null;
  }
}

async function testFetchToday(locationId) {
  console.log('Test 2: Fetch Today Weather');
  console.log('----------------------------');
  
  const text = await fetchToday(locationId);
  
  console.log(`Text length: ${text.length} characters`);
  console.log('Sample text:');
  console.log(text.substring(0, 200));
  console.log('...');
  
  if (text.length > 0) {
    console.log('✓ Fetch today test passed\n');
  } else {
    console.log('✗ No data fetched\n');
  }
  
  return text;
}

async function testFetchForecast(locationId) {
  console.log('Test 3: Fetch Forecast');
  console.log('----------------------');
  
  const text = await fetchForecast(locationId);
  
  console.log(`Text length: ${text.length} characters`);
  console.log('Sample text:');
  console.log(text.substring(0, 200));
  console.log('...');
  
  if (text.length > 0) {
    console.log('✓ Fetch forecast test passed\n');
  } else {
    console.log('✗ No data fetched\n');
  }
}

async function runTests() {
  try {
    const locationId = await testSearch();
    
    if (locationId) {
      await testFetchToday(locationId);
      await testFetchForecast(locationId);
    }
    
    console.log('All scraper tests completed!');
  } catch (error) {
    console.error('Test failed with error:', error);
  }
}

runTests();

