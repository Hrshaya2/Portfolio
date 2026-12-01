const {
  verifyPassword,
  createSessionToken,
  isAuthenticated,
  setSessionCookie,
  clearSessionCookie,
  parseJsonBody,
  sendJson
} = require('./_lib/auth');
const { getGitHubConfig } = require('./_lib/github');

module.exports = async function handler(req, res) {
  const gh = getGitHubConfig();
  const configured = {
    adminPassword: Boolean(process.env.ADMIN_PASSWORD),
    githubToken: Boolean(gh.token),
    owner: gh.owner,
    repo: gh.repo,
    branch: gh.branch
  };

  if (req.method === 'GET') {
    return sendJson(res, 200, {
      authenticated: isAuthenticated(req),
      configured
    });
  }

  if (req.method === 'POST') {
    if (!process.env.ADMIN_PASSWORD) {
      return sendJson(res, 500, {
        error: 'ADMIN_PASSWORD environment variable is not set on Vercel.'
      });
    }

    try {
      const body = await parseJsonBody(req);
      const password = body && body.password;

      if (!verifyPassword(password)) {
        return sendJson(res, 401, {
          error: 'Invalid admin password.'
        });
      }

      const token = createSessionToken();
      setSessionCookie(req, res, token);

      return sendJson(res, 200, {
        ok: true,
        authenticated: true,
        configured
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || 'Bad request' });
    }
  }

  if (req.method === 'DELETE') {
    clearSessionCookie(req, res);
    return sendJson(res, 200, { ok: true, authenticated: false });
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return sendJson(res, 405, { error: 'Method not allowed' });
};
