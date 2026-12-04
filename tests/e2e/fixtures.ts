import { test as base } from '@playwright/test';

export * from '@playwright/test';

/**
 * Every browser test imports `test` from here. Ezoic's consent window and
 * scripts (EZOIC in src/config.ts) never load in tests: requests to Ezoic are
 * aborted, so pages behave as if an ad blocker stopped them.
 */
export const test = base.extend<{ blockEzoic: void }>({
  blockEzoic: [
    async ({ context }, use) => {
      await context.route(/gatekeeperconsent\.com|ezojs\.com|ezoicanalytics\.com/, (route) => route.abort());
      await use();
    },
    { auto: true },
  ],
});
