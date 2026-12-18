const API_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('Starting API Health Checks...\n');
  let passed = 0;
  let failed = 0;

  const endpoints = [
    { name: 'Public Feed', method: 'GET', url: '/complaints/public' },
    { name: 'GIS Map Data', method: 'GET', url: '/complaints/map' },
    { name: 'Departments List', method: 'GET', url: '/departments' },
  ];
 
  for (const ep of endpoints) {
    try {
      const res = await fetch(`${API_URL}${ep.url}`, { method: ep.method });
      if (res.status === 200) {
        console.log(`✅ [PASS] ${ep.name} (${ep.method} ${ep.url}) - Status: ${res.status}`);
        passed++;
      } else if (res.status === 401) {
        console.log(`✅ [PASS] ${ep.name} (${ep.method} ${ep.url}) - Status: 401 (Auth Required, Expected)`);
        passed++;
      } else {
        console.log(`❌ [FAIL] ${ep.name} (${ep.method} ${ep.url}) - Status: ${res.status}`);
        failed++;
      }
    } catch (error) {
      console.log(`❌ [FAIL] ${ep.name} (${ep.method} ${ep.url}) - Error: ${error.message}`);
      failed++;
    }
  }

  console.log(`\nTest Summary: ${passed} Passed, ${failed} Failed`);
}

runTests();
