const fs = require('fs');
const path = require('path');
const { isAuthenticated, parseJsonBody, sendJson } = require('./_lib/auth');
const { getGitHubConfig, getGitHubFile, commitGitHubFile } = require('./_lib/github');

const DATA_FILE_REPO_PATH = 'data/portfolio.json';

function readLocalPortfolioData() {
  const localPath = path.join(process.cwd(), 'data', 'portfolio.json');
  const raw = fs.readFileSync(localPath, 'utf8');
  return JSON.parse(raw);
}

function validatePortfolioData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return 'Portfolio payload must be a JSON object.';
  }
  const requiredSections = ['meta', 'customization', 'hero', 'about', 'skills', 'experience', 'certifications', 'projects', 'contact', 'footer'];
  for (const key of requiredSections) {
    if (!data[key] || typeof data[key] !== 'object') {
      return `Missing or invalid "${key}" section in portfolio data.`;
    }
  }
  return null;
}

module.exports = async function handler(req, res) {
  const gh = getGitHubConfig();

  if (req.method === 'GET') {
    try {
      // If admin is signed in and GitHub token is configured, fetch live from GitHub
      // so the panel always displays the most recently committed changes immediately.
      if (isAuthenticated(req) && gh.token) {
        try {
          const remote = await getGitHubFile(DATA_FILE_REPO_PATH);
          if (remote && remote.text) {
            return sendJson(res, 200, {
              source: 'github',
              data: JSON.parse(remote.text)
            });
          }
        } catch (ghErr) {
          console.warn('GitHub read fallback to local file:', ghErr.message);
        }
      }

      const localData = readLocalPortfolioData();
      return sendJson(res, 200, {
        source: 'local',
        data: localData
      });
    } catch (err) {
      return sendJson(res, 500, { error: err.message || 'Failed to load portfolio data' });
    }
  }

  if (req.method === 'POST') {
    if (!isAuthenticated(req)) {
      return sendJson(res, 401, { error: 'Unauthorized. Please log in again.' });
    }

    if (!gh.token) {
      return sendJson(res, 500, {
        error: 'GITHUB_TOKEN environment variable is not set in Vercel. Please add it to enable saving.'
      });
    }

    try {
      const body = await parseJsonBody(req);
      const data = body && body.data ? body.data : body;
      const commitMessage =
        (body && typeof body.commitMessage === 'string' && body.commitMessage.trim()) ||
        'chore(admin): update portfolio content and customization';

      const validationError = validatePortfolioData(data);
      if (validationError) {
        return sendJson(res, 400, { error: validationError });
      }

      const formattedJson = JSON.stringify(data, null, 2) + '\n';
      const contentBase64 = Buffer.from(formattedJson, 'utf8').toString('base64');

      const result = await commitGitHubFile({
        filePath: DATA_FILE_REPO_PATH,
        contentBase64,
        message: commitMessage
      });

      return sendJson(res, 200, {
        ok: true,
        commitSha: result.commitSha,
        commitUrl: result.commitUrl,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      return sendJson(res, 500, { error: err.message || 'Failed to save portfolio data' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return sendJson(res, 405, { error: 'Method not allowed' });
};
