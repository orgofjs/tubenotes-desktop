const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const packageMetadata = require('../package.json');

const {
  getNavigationTarget,
  getSafeExternalUrl,
  isTrustedInternalUrl,
  resolveAppResourcePath,
} = require('../lib/electronSecurity');

test('navigation only maps supported application routes', () => {
  assert.equal(getNavigationTarget('/'), 'app://./index.html');
  assert.equal(getNavigationTarget('/kanban'), 'app://./kanban/index.html');
  assert.throws(() => getNavigationTarget('/kanban?external=1'), /Unsupported navigation path/);
  assert.throws(() => getNavigationTarget('../outside'), /Unsupported navigation path/);
  assert.throws(() => getNavigationTarget(null), /Unsupported navigation path/);
});

test('Electron packaging includes the main-process security helper', () => {
  assert.ok(packageMetadata.build.files.includes('lib/electronSecurity.js'));
});

test('internal URL checks require the exact application origin', () => {
  assert.equal(isTrustedInternalUrl('http://localhost:3000/kanban', true), true);
  assert.equal(isTrustedInternalUrl('https://localhost:3000/', true), false);
  assert.equal(isTrustedInternalUrl('http://localhost:3001/', true), false);
  assert.equal(isTrustedInternalUrl('http://127.0.0.1:3000/', true), false);
  assert.equal(isTrustedInternalUrl('http://user@localhost:3000/', true), false);

  assert.equal(isTrustedInternalUrl('app://./index.html', false), true);
  assert.equal(isTrustedInternalUrl('app://other/index.html', false), false);
  assert.equal(isTrustedInternalUrl('app://user@./index.html', false), false);
  assert.equal(isTrustedInternalUrl('file:///index.html', false), false);
});

test('only HTTP and HTTPS URLs may be opened externally', () => {
  assert.equal(getSafeExternalUrl('https://example.com/path'), 'https://example.com/path');
  assert.equal(getSafeExternalUrl('http://example.com/'), 'http://example.com/');
  assert.equal(getSafeExternalUrl('javascript:alert(1)'), null);
  assert.equal(getSafeExternalUrl('file:///secret.txt'), null);
  assert.equal(getSafeExternalUrl('data:text/html,unsafe'), null);
  assert.equal(getSafeExternalUrl('not a URL'), null);
  assert.equal(getSafeExternalUrl(null), null);
});

test('app resource resolution confines normal files to the export directory', () => {
  const outputDirectory = path.resolve('test-output');

  assert.equal(
    resolveAppResourcePath('app://./index.html', outputDirectory),
    path.join(outputDirectory, 'index.html')
  );
  assert.equal(
    resolveAppResourcePath('app://._next/static/chunk.js', outputDirectory),
    path.join(outputDirectory, '._next', 'static', 'chunk.js')
  );
});

test('app resource resolution rejects traversal and non-app protocols', () => {
  const outputDirectory = path.resolve('test-output');

  assert.throws(
    () => resolveAppResourcePath('app://./..%2f..%2fsecret.txt', outputDirectory),
    /outside the output directory/
  );
  assert.throws(
    () => resolveAppResourcePath('file:///secret.txt', outputDirectory),
    /Unsupported app resource protocol/
  );
  assert.throws(
    () => resolveAppResourcePath('app://./%E0%A4%A', outputDirectory),
    URIError
  );
});
