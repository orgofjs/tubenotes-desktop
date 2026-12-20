const path = require('node:path');

const navigationTargets = Object.freeze({
  '/': 'app://./index.html',
  '/kanban': 'app://./kanban/index.html',
});

function getNavigationTarget(requestedPath) {
  if (
    typeof requestedPath !== 'string' ||
    !Object.prototype.hasOwnProperty.call(navigationTargets, requestedPath)
  ) {
    throw new Error(`Unsupported navigation path: ${requestedPath}`);
  }

  return navigationTargets[requestedPath];
}

function isTrustedInternalUrl(targetUrl, isDev) {
  try {
    const parsedUrl = new URL(targetUrl);
    if (parsedUrl.username || parsedUrl.password) return false;

    return isDev
      ? parsedUrl.protocol === 'http:' &&
          parsedUrl.hostname === 'localhost' &&
          parsedUrl.port === '3000'
      : parsedUrl.protocol === 'app:' &&
          parsedUrl.hostname === '.' &&
          !parsedUrl.port;
  } catch {
    return false;
  }
}

function getSafeExternalUrl(targetUrl) {
  if (typeof targetUrl !== 'string') return null;

  try {
    const parsedUrl = new URL(targetUrl);
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      return null;
    }

    return parsedUrl.href;
  } catch {
    return null;
  }
}

function resolveAppResourcePath(requestUrl, outputDirectory) {
  const parsedUrl = new URL(requestUrl);
  if (parsedUrl.protocol !== 'app:') {
    throw new Error('Unsupported app resource protocol');
  }

  const outputPath = path.resolve(outputDirectory);
  const requestedPath = decodeURIComponent(`${parsedUrl.host}${parsedUrl.pathname}`)
    .replace(/^\.\//, '')
    .replace(/^[/\\]+/, '');
  const filePath = path.resolve(outputPath, requestedPath);
  const relativePath = path.relative(outputPath, filePath);

  if (
    relativePath === '..' ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error('Requested app resource is outside the output directory');
  }

  return filePath;
}

module.exports = {
  getNavigationTarget,
  getSafeExternalUrl,
  isTrustedInternalUrl,
  resolveAppResourcePath,
};
