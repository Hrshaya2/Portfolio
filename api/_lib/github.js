function getGitHubConfig() {
  return {
    token: process.env.GITHUB_TOKEN || '',
    owner: process.env.GITHUB_OWNER || 'Hrshaya2',
    repo: process.env.GITHUB_REPO || 'Portfolio',
    branch: process.env.GITHUB_BRANCH || 'main'
  };
}

function encodeGitHubPath(filePath) {
  return filePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function buildHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'Portfolio-Admin-CMS'
  };
}

async function getGitHubFile(filePath) {
  const { token, owner, repo, branch } = getGitHubConfig();
  if (!token) {
    throw new Error('GITHUB_TOKEN is not configured');
  }

  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeGitHubPath(filePath)}?ref=${encodeURIComponent(branch)}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(token)
  });

  if (response.status === 404) {
    return null;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `GitHub GET failed (${response.status})`);
  }

  const cleanedBase64 = (data.content || '').replace(/\n/g, '');
  return {
    sha: data.sha,
    base64: cleanedBase64,
    text: Buffer.from(cleanedBase64, 'base64').toString('utf8')
  };
}

async function commitGitHubFile({ filePath, contentBase64, message }, attempt = 1) {
  const { token, owner, repo, branch } = getGitHubConfig();
  if (!token) {
    throw new Error('GITHUB_TOKEN is not configured');
  }

  const existing = await getGitHubFile(filePath);
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeGitHubPath(filePath)}`;
  const payload = {
    message,
    content: contentBase64,
    branch
  };
  if (existing && existing.sha) {
    payload.sha = existing.sha;
  }

  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      ...buildHeaders(token),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const data = await response.json().catch(() => ({}));

  if (response.status === 409 && attempt < 2) {
    return commitGitHubFile({ filePath, contentBase64, message }, attempt + 1);
  }

  if (!response.ok) {
    throw new Error(data.message || `GitHub PUT failed (${response.status})`);
  }

  return {
    commitSha: data.commit && data.commit.sha,
    commitUrl: data.commit && data.commit.html_url,
    rawUrl: `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${filePath}`
  };
}

module.exports = {
  getGitHubConfig,
  getGitHubFile,
  commitGitHubFile
};
