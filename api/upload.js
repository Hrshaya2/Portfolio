const path = require('path');
const { isAuthenticated, parseJsonBody, sendJson } = require('./_lib/auth');
const { getGitHubConfig, commitGitHubFile } = require('./_lib/github');

const ALLOWED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.svg',
  '.ico',
  '.pdf'
]);

const MAX_BYTES = 3.5 * 1024 * 1024; // 3.5 MB decoded (stays within Vercel 4.5 MB body limit)

function sanitizeFilename(originalName, keepExactName = false) {
  const base = path.basename(String(originalName || 'upload.png'));
  const ext = path.extname(base).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(`Unsupported file type "${ext}". Allowed: PNG, JPG, WEBP, GIF, SVG, ICO, PDF.`);
  }

  const rawStem = base.slice(0, base.length - ext.length);
  const cleanStem = rawStem
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'asset';

  if (keepExactName) {
    return `${cleanStem}${ext}`;
  }

  const stamp = Date.now().toString(36);
  return `${cleanStem}-${stamp}${ext}`;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  if (!isAuthenticated(req)) {
    return sendJson(res, 401, { error: 'Unauthorized. Please log in again.' });
  }

  const gh = getGitHubConfig();
  if (!gh.token) {
    return sendJson(res, 500, {
      error: 'GITHUB_TOKEN environment variable is not set in Vercel.'
    });
  }

  try {
    const body = await parseJsonBody(req);
    const filename = body && body.filename;
    let contentBase64 = body && body.contentBase64;
    const keepExactName = Boolean(body && body.keepExactName);

    if (!filename || typeof contentBase64 !== 'string' || !contentBase64) {
      return sendJson(res, 400, { error: 'Missing filename or file content.' });
    }

    // Strip data URL prefix if present (e.g. data:image/png;base64,...)
    const commaIdx = contentBase64.indexOf(',');
    if (contentBase64.startsWith('data:') && commaIdx !== -1) {
      contentBase64 = contentBase64.slice(commaIdx + 1);
    }

    const decoded = Buffer.from(contentBase64, 'base64');
    if (decoded.length === 0) {
      return sendJson(res, 400, { error: 'Uploaded file is empty.' });
    }
    if (decoded.length > MAX_BYTES) {
      return sendJson(res, 413, {
        error: 'File is too large. Please keep uploads under 3.5 MB.'
      });
    }

    const safeName = sanitizeFilename(filename, keepExactName);
    const repoPath = `assets/images/${safeName}`;

    const result = await commitGitHubFile({
      filePath: repoPath,
      contentBase64: decoded.toString('base64'),
      message: `chore(admin): upload asset ${safeName}`
    });

    return sendJson(res, 200, {
      ok: true,
      path: repoPath,
      filename: safeName,
      previewUrl: result.rawUrl,
      commitSha: result.commitSha,
      commitUrl: result.commitUrl
    });
  } catch (err) {
    return sendJson(res, 400, { error: err.message || 'Upload failed' });
  }
};
