'use strict';
const {chromium,webkit} = require('playwright');
// Apply identical network policy to both trials. Existing fixture mocks still run.
const origin = new URL(process.env.WEB_BASE_URL).origin;
if (origin !== 'http://127.0.0.1:9064') throw Error('Loopback required');
for (const type of [chromium,webkit]) {
  const launch = type.launch.bind(type);
  type.launch = async (...args) => {
    const browser = await launch(...args), open = browser.newContext.bind(browser);
    browser.newContext = async (...opts) => {
      const ctx = await open({...opts[0], serviceWorkers:'block'});
      await ctx.route(u => u.origin !== origin, route => route.abort('blockedbyclient'));
      return ctx;
    };
    return browser;
  };
}
