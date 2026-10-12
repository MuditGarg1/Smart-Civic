const { askCivicAssistant } = require('./services/rag.service');

(async () => {
  const tests = [
    ['how much time did it take to resolve complaint', 'SLA'],
    ['how long does it take to resolve', 'SLA'],
    ['how can i raise a complaint through this website', 'SUBMIT'],
    ['how to track my complaint', 'TRACK'],
    ['my complaint is not resolved for 7 days', 'ESCALATE'],
    ['there is a pothole on my road', 'POTHOLE'],
    ['hello', 'GREETING'],
    ['what departments are there', 'DEPT LIST'],
  ];

  for (const [q, label] of tests) {
    const res = await askCivicAssistant(q);
    const a = res.answer.substring(0, 80);
    console.log(`[${label}] Q: "${q}"\n  → ${a}...\n`);
  }
  process.exit(0);
})();
