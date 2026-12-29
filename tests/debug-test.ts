import { chromium } from 'playwright';

async function debugTest() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  // 콘솔 로그 캡처
  page.on('console', msg => {
    console.log(`[Browser ${msg.type()}]:`, msg.text());
  });

  // 에러 캡처
  page.on('pageerror', error => {
    console.error('[Browser Error]:', error.message);
  });

  console.log('Loading page...');
  await page.goto('http://localhost:8000/pages/interaction-test/index.html');

  console.log('Waiting for page load...');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);

  console.log('Checking for test API...');
  const hasAPI = await page.evaluate(() => {
    return {
      hasWindow: typeof window !== 'undefined',
      hasTestAPI: typeof (window as any).__GSAP_KIT_TEST__ !== 'undefined',
      windowKeys: Object.keys(window).filter(k => k.includes('TEST') || k.includes('test')),
    };
  });

  console.log('API Check Result:', hasAPI);

  if (hasAPI.hasTestAPI) {
    console.log('✅ Test API found! Running test...');
    const result = await page.evaluate(async () => {
      const testAPI = (window as any).__GSAP_KIT_TEST__;
      return await testAPI.run();
    });
    console.log('Test Result:', JSON.stringify(result, null, 2));
  } else {
    console.log('❌ Test API not found!');
    console.log('Available window properties:', hasAPI.windowKeys);
  }

  await page.waitForTimeout(5000);
  await browser.close();
}

debugTest().catch(console.error);
