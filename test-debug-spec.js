import { chromium } from 'playwright';

(async () => {
  console.log('🔍 Debugging JSON spec loading...\n');

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Navigate to gsap-test page
  console.log('📄 Loading gsap-test page...');
  await page.goto('http://localhost:8000/pages/gsap-test/');
  await page.waitForLoadState('networkidle');
  console.log('✅ Page loaded\n');

  // Check what's available
  const globals = await page.evaluate(() => {
    return {
      hasGsapTest: typeof window.gsapTest !== 'undefined',
      hasRunTestsFromFile: typeof window.runTestsFromFile !== 'undefined',
      gsapTestKeys: window.gsapTest ? Object.keys(window.gsapTest) : [],
    };
  });

  console.log('📦 Global objects:');
  console.log(JSON.stringify(globals, null, 2));
  console.log('');

  // Try to load and inspect the JSON spec
  console.log('📋 Loading JSON spec...');
  const specData = await page.evaluate(async () => {
    try {
      const response = await fetch('/test-specs/gsap.spec.json');
      const spec = await response.json();

      // Log first test case
      const firstSuite = spec.suites[0];
      const firstTest = firstSuite.tests[0];

      return {
        specName: spec.metadata.title,
        firstSuiteName: firstSuite.name,
        firstTestName: firstTest.name,
        firstTestType: firstTest.type,
        firstTestSimulation: firstTest.simulation,
        firstTestAssert: firstTest.assert,
        firstTestSetup: firstTest.setup,
      };
    } catch (error) {
      return { error: error.message };
    }
  });

  console.log('Spec Data:');
  console.log(JSON.stringify(specData, null, 2));
  console.log('');

  // Try to run the spec and capture detailed error
  console.log('🧪 Running spec with detailed logging...');
  const result = await page.evaluate(async () => {
    try {
      // Enable detailed logging
      const originalConsoleLog = console.log;
      const logs = [];
      console.log = (...args) => {
        logs.push(args.join(' '));
        originalConsoleLog(...args);
      };

      const runSpecTests = window.gsapTest.runSpecTests;
      const report = await runSpecTests('/test-specs/gsap.spec.json');

      console.log = originalConsoleLog;

      return {
        success: true,
        report,
        logs,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        stack: error.stack,
      };
    }
  });

  if (result.success) {
    console.log('✅ Spec execution completed');
    console.log(`Total: ${result.report.total}`);
    console.log(`Passed: ${result.report.passed}`);
    console.log(`Failed: ${result.report.failed}`);

    if (result.report.failed > 0) {
      console.log('\n❌ Failed tests:');
      for (const suite of result.report.suites) {
        for (const test of suite.tests) {
          if (!test.passed) {
            console.log(`  ${suite.name} > ${test.name}`);
            console.log(`    Error: ${test.error}`);
          }
        }
      }
    }
  } else {
    console.log('❌ Spec execution failed');
    console.log(`Error: ${result.error}`);
    console.log(`Stack: ${result.stack}`);
  }

  console.log('\n👋 Debug complete. Press Ctrl+C to close...');

  // Keep browser open for inspection
  await new Promise(() => {});
})();
