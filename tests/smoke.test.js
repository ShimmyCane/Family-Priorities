/* node tests/smoke.test.js : demo mode in headless Chromium at three widths, all outside network blocked. */
'use strict';
var path = require('path'), assert = require('assert'), url = require('url');
var chromium = require('playwright').chromium;
var PAGE = url.pathToFileURL(path.join(__dirname, '..', 'index.html')).href + '?demo=1';

(async function () {
  var browser = await chromium.launch();
  try {
    for (var width of [375, 768, 1180]) {
      var page = await browser.newPage({ viewport: { width: width, height: 800 } }), errors = [];
      page.on('pageerror', function (e) { errors.push(e.message); });
      page.on('console', function (m) { if (m.type() === 'error') errors.push(m.text()); });
      await page.route(/^https?:/, function (r) { return r.abort(); });
      await page.goto(PAGE);
      var fits = async function (where) {
        var over = await page.evaluate(function () {
          return Array.from(document.querySelectorAll('html, .screen, .drawer:not([hidden]), .sheet')).filter(function (n) { return n.scrollWidth > n.clientWidth + 1; }).map(function (n) { return n.className || n.tagName; });
        });
        assert.deepStrictEqual(over, [], width + ' px, ' + where + ': horizontal scroll');
      };
      for (var screen of ['top', 'lists', 'calendar', 'done']) { await page.click('[data-screen="' + screen + '"]'); await fits(screen); }
      await page.click('#gear'); await fits('settings'); await page.click('#gear');
      await page.click('[data-screen="top"]');
      await page.click('.card-title >> visible=true'); await fits('task'); await page.keyboard.press('Escape');

      /* shopping keeps updating after leaving it while data changes */
      var shop = async function () { await page.click('[data-screen="lists"]'); await page.click('.tile:has-text("Shopping")'); };
      await shop();
      await page.click('[data-screen="top"]');
      await page.evaluate(function () { return window.FP.store.addItem('Added elsewhere'); });
      await shop(); await fits('shopping');
      assert.strictEqual(await page.locator('.fps-name', { hasText: 'Added elsewhere' }).count(), 1, 'shopping is current');
      await page.fill('.fps-add input', 'Typed here'); await page.click('.fps-add button');
      await page.locator('.fps-name', { hasText: 'Typed here' }).waitFor({ timeout: 2000 });

      assert.deepStrictEqual(errors, [], width + ' px: page errors');
      await page.close();
      console.log('ok   ' + width + ' px');
    }
  } finally { await browser.close(); }
})().catch(function (e) { console.log('FAIL ' + e.message); process.exit(1); });
