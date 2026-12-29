import { chromium } from 'playwright';

async function debugTest() {
  const browser = await chromium.launch({ headless: false, slowMo: 100 });
  const context = await browser.newContext();
  const page = await context.newPage();

  const logs = [];

  page.on('console', msg => {
    const text = msg.text();
    logs.push(text);
    console.log(`[Browser]:`, text);
  });

  page.on('pageerror', error => {
    console.error('[Browser Error]:', error.message);
  });

  console.log('Loading page...\n');
  await page.goto('http://localhost:8000/pages/interaction-test/index.html');

  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);

  console.log('\n✅ Test API found! Running test...\n');
  try {
    const result = await page.evaluate(async () => {
      const testAPI = window.__GSAP_KIT_TEST__;
      return await testAPI.run();
    });

    console.log(`\n${'='.repeat(60)}`);
    console.log('TEST RESULT SUMMARY');
    console.log('='.repeat(60));
    console.log('Total:', result.total);
    console.log('Passed:', result.passed);
    console.log('Failed:', result.failed);
    console.log('Pass Rate:', `${result.passRate}%`);
    console.log('Duration:', `${(result.duration / 1000).toFixed(2)}s`);
    console.log('='.repeat(60));

    console.log('\nSuites:');
    result.suites.forEach((suite, idx) => {
      console.log(`\n${idx + 1}. ${suite.name}`);
      suite.tests.forEach((test, _testIdx) => {
        const status = test.passed ? '✅' : '❌';
        console.log(`   ${status} ${test.name} (${test.duration}ms)`);
        if (!test.passed && test.error) {
          console.log(`      Error: ${test.error}`);
        }
      });
    });

    // Complete All Matches 테스트 로그 필터링
    console.log(`\n${'='.repeat(60)}`);
    console.log('Complete All Matches - Detailed Logs');
    console.log('='.repeat(60));
    const completeTestLogs = logs.filter(
      log =>
        log.includes('Complete All Matches') ||
        log.includes('Setup:') ||
        log.includes('correctCount') ||
        log.includes('Connecting')
    );
    completeTestLogs.forEach(log => console.log(log));
  } catch (error) {
    console.error('\n❌ Test execution failed:', error.message);
  }

  await page.waitForTimeout(3000);
  await browser.close();
}

debugTest().catch(console.error);
