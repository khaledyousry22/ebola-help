/** Starting the jobs on GitHub (see index.ts). Kept apart because Cloudflare accepts only the handler as an export of index.ts. */
export const REPOSITORY = 'khaledyousry22/ebola-help';

/** Which job each schedule starts. Same times (UTC) as `triggers` in wrangler.jsonc. */
export const JOBS: Record<string, string> = {
  '7 * * * *': 'news.yml',
  '25 */3 * * *': 'outbreak.yml',
};

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  GITHUB_KEY?: string;
}

/** Starts a job on GitHub. An error shows the run as failed in Cloudflare. */
export async function startJob(workflow: string, key: string): Promise<void> {
  const response = await fetch(`https://api.github.com/repos/${REPOSITORY}/actions/workflows/${workflow}/dispatches`, {
    method: 'POST',
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
      'user-agent': 'ebola-help-timer',
      'x-github-api-version': '2022-11-28',
    },
    body: JSON.stringify({ ref: 'main' }),
  });
  if (!response.ok) throw new Error(`GitHub did not start ${workflow}: ${response.status}`);
}
