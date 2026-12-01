# Portfolio Admin Panel Setup (Vercel + GitHub)

Your portfolio now includes a full Admin Panel at `/admin` powered by Vercel Serverless Functions (`/api/*`) and automatic GitHub commits (`data/portfolio.json` + `assets/images/*`).

## 1. Create a GitHub Fine-Grained Personal Access Token

1. Go to GitHub -> **Settings** -> **Developer settings** -> **Personal access tokens** -> **Fine-grained tokens** -> **Generate new token**.
2. **Token name**: `Portfolio Admin CMS`
3. **Repository access**: Choose **Only select repositories** -> select `Hrshaya2/Portfolio`.
4. **Permissions -> Repository permissions**:
   - **Contents**: **Read and write**
5. Click **Generate token** and copy the token (starts with `github_pat_...`).

## 2. Add Environment Variables in Vercel

Open your project on **Vercel Dashboard** -> **Settings** -> **Environment Variables** and add:

| Variable Name | Required | Example / Value |
|---|---|---|
| `ADMIN_PASSWORD` | Yes | A strong password you want to use to log into `/admin` |
| `GITHUB_TOKEN` | Yes | Your `github_pat_...` token from Step 1 |
| `AUTH_SECRET` | Recommended | Any random 32+ character string for signing session cookies |
| `GITHUB_OWNER` | Optional | Defaults to `Hrshaya2` |
| `GITHUB_REPO` | Optional | Defaults to `Portfolio` |
| `GITHUB_BRANCH` | Optional | Defaults to `main` |

Select **Production** (and Preview/Development if needed), then **Save**.

## 3. Deploy & Use

1. Push your changes to GitHub (`git add . && git commit -m "Add admin panel" && git push`).
2. Vercel will automatically deploy your site + `/api` serverless functions.
3. Visit `https://your-site.vercel.app/admin` and log in with your `ADMIN_PASSWORD`.
4. Edit content, upload images/CV, customize colors/fonts/sections, click **Live Preview** to test, and click **Publish to Live** — Vercel automatically redeploys in ~20 seconds!
