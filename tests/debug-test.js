import { chromium } from 'playwright';

async function debugTest() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  page.on('console', msg => {
    console.log(`[Browser ${msg.type()}]:`, msg.text());
  });

  page.on('pageerror', error => {
    console.error('[Browser Error]:', error.message);
  });

  console.log('Loading page...');
  await page.goto('http://localhost:8000/pages/interaction-test/index.html');

  console.log('Waiting for page load...');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);

  console.log('\nChecking for test API...');
  const hasAPI = await page.evaluate(() => {
    return {
      hasWindow: typeof window !== 'undefined',
      hasTestAPI: typeof window.__GSAP_KIT_TEST__ !== 'undefined',
      hasTestRunner: typeof window.testRunner !== 'undefined',
      windowKeys: Object.keys(window).filter(k => k.includes('TEST') || k.includes('test') || k.includes('GSAP')),
    };
  });

  console.log('API Check Result:', JSON.stringify(hasAPI, null, 2));

  if (hasAPI.hasTestAPI) {
    console.log('\n✅ Test API found! Running test...');
    try {
      const result = await page.evaluate(async () => {
        const testAPI = window.__GSAP_KIT_TEST__;
        return await testAPI.run();
      });
      console.log('\n✅ Test Result:');
      console.log('  Total:', result.total);
      console.log('  Passed:', result.passed);
      console.log('  Failed:', result.failed);
      console.log('  Pass Rate:', `${result.passRate}%`);
      console.log('  Duration:', `${(result.duration / 1000).toFixed(2)}s`);
    } catch (error) {
      console.error('\n❌ Test execution failed:', error.message);
    }
  } else {
    console.log('\n❌ Test API not found!');
    console.log('Available keys:', hasAPI.windowKeys);
  }

  await browser.close();
}

debugTest().catch(console.error);
