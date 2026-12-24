/** The timer that starts the news and figures jobs (worker/index.ts). */
import { existsSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as entry from '../../worker/index';
import { JOBS, REPOSITORY, type Env } from '../../worker/timer';

const timer = entry.default;

const env = (key?: string): Env => ({
  ASSETS: { fetch: async () => new Response('page not found', { status: 404 }) },
  ...(key ? { GITHUB_KEY: key } : {}),
});

afterEach(() => vi.unstubAllGlobals());

describe('timer', () => {
  it('exports only the handler, or Cloudflare refuses to run it', () => {
    expect(Object.keys(entry)).toEqual(['default']);
  });

  it('has the same schedules as wrangler.jsonc, for jobs that exist', () => {
    const crons = /"crons": \[(.*)\]/.exec(readFileSync('wrangler.jsonc', 'utf8'))![1]!;
    expect(JSON.parse(`[${crons}]`)).toEqual(Object.keys(JOBS));
    for (const file of Object.values(JOBS)) {
      expect(existsSync(`.github/workflows/${file}`), file).toBe(true);
      expect(readFileSync(`.github/workflows/${file}`, 'utf8')).toContain('workflow_dispatch:');
    }
  });

  it('starts the right job with the key', async () => {
    const call = vi.fn(async (_url: string, _init: RequestInit) => new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', call);
    for (const [cron, file] of Object.entries(JOBS)) {
      await timer.scheduled({ cron }, env(' secret\n'));
      const [url, init] = call.mock.lastCall!;
      expect(url).toBe(`https://api.github.com/repos/${REPOSITORY}/actions/workflows/${file}/dispatches`);
      expect(init.method).toBe('POST');
      expect(new Headers(init.headers).get('authorization')).toBe('Bearer secret');
      expect(init.body).toBe('{"ref":"main"}');
    }
  });

  it('does nothing without the key, and fails visibly when GitHub refuses', async () => {
    const call = vi.fn(async () => new Response(null, { status: 401 }));
    vi.stubGlobal('fetch', call);
    await timer.scheduled({ cron: '7 * * * *' }, env());
    expect(call).not.toHaveBeenCalled();
    await expect(timer.scheduled({ cron: '7 * * * *' }, env('old'))).rejects.toThrow(/news\.yml: 401/);
  });

  it('answers unknown addresses with the "page not found" page', async () => {
    expect((await timer.fetch(new Request('https://ebola.help/nope/'), env())).status).toBe(404);
  });
});
