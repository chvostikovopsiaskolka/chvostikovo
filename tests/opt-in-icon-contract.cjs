const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
module.exports = ({ directory, defaultManifest, appName }) => {
  const local = suffix => path.join(directory, suffix);
  const html = fs.readFileSync(local("index.html"), "utf8");
  const script = fs.readFileSync(local("install-preview.js"), "utf8");
  const manifest = JSON.parse(fs.readFileSync(local("install-preview.webmanifest"), "utf8"));
  const regular = JSON.parse(fs.readFileSync(defaultManifest, "utf8"));
  assert.match(html, /name="robots" content="noindex, nofollow"/);
  assert.match(html, /rel="apple-touch-icon" sizes="180x180" href="\/install-preview\/install-preview-180\.png\?v=20261217-v2"/);
  assert.match(html, /rel="manifest" href="\/install-preview\/install-preview\.webmanifest\?v=20261217-v2"/);
  assert.match(html, /name="theme-color" content="#773762"/);
  assert.match(html, /name="apple-mobile-web-app-status-bar-style" content="black-translucent"/);
  assert.doesNotMatch(html, /<form|<input|https?:\/\//i);
  assert.equal(manifest.id, "/install-preview/");
  assert.notEqual(manifest.id, regular.id ?? regular.start_url);
  assert.equal(manifest.name, appName);
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.theme_color, "#773762");
  assert.equal(manifest.background_color, "#773762");
  assert.equal(manifest.start_url, "/?bellin-start=1");
  assert.equal(manifest.scope, regular.scope);
  assert.deepEqual(manifest.icons.map(icon => [icon.src, icon.sizes, icon.type]), [192, 512].map(size =>
    ["/install-preview/install-preview-" + size + ".png?v=20261217-v2", size + "x" + size, "image/png"]));
  assert.doesNotMatch(JSON.stringify(regular), /install-preview/);
  for (const size of [180, 192, 512]) {
    const png = fs.readFileSync(local("install-preview-" + size + ".png"));
    assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [size, size]);
  }
  assert.doesNotMatch(script, /fetch\(|serviceWorker|localStorage|sessionStorage|document\.cookie/);
  for (const [ios, display, expected] of [[false, false, []], [true, false, ["/?bellin-start=1"]], [false, true, ["/?bellin-start=1"]]]) {
    const destinations = [];
    vm.runInNewContext(script, { navigator: { standalone: ios }, window: {
      matchMedia: query => ({ matches: query === "(display-mode: standalone)" && display }),
      location: { replace: url => destinations.push(url) },
    } }, { timeout: 1000 });
    assert.deepEqual(destinations, expected);
  }
};
