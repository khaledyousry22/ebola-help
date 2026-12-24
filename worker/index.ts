/**
 * The site's timer. Cloudflare runs it on the schedule in wrangler.jsonc, and
 * it starts the news and figures jobs on GitHub at the promised times. (GitHub
 * starts scheduled jobs late, or skips them, when it is busy: in December 2026
 * the hourly news job ran about every six hours.)
 *
 * It needs a GitHub key saved in Cloudflare as the secret GITHUB_KEY, limited
 * to starting jobs in this repository (setup: DEPLOY.md). Without the key it
 * does nothing, and GitHub's own schedule goes on working as a fallback.
 *
 * Pages are served straight from dist/ without running this code. Only
 * addresses that match no page reach `fetch`, which answers with the site's
 * "page not found" page, as before.
 */
import { JOBS, startJob, type Env } from './timer';

export default {
  async scheduled(event: { cron: string }, env: Env): Promise<void> {
    const workflow = JOBS[event.cron];
    if (workflow && env.GITHUB_KEY) await startJob(workflow, env.GITHUB_KEY.trim());
  },

  fetch(request: Request, env: Env): Promise<Response> {
    return env.ASSETS.fetch(request);
  },
};
