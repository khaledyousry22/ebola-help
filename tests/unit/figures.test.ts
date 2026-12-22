import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import outbreak from '../../src/data/outbreak.json' with { type: 'json' };
import { withHeadline } from '../../scripts/outbreak/lib/history';
import { HISTORY, historySchema, weeklyPeriods, withPoint } from '../../src/lib/figures';

const FILE = 'src/data/figures-history.json';

describe('the outbreak week by week', () => {
  it('ends with the figures in the banner', () => {
    expect(HISTORY.at(-1)).toEqual({ asOf: outbreak.headline.asOf, cases: outbreak.headline.confirmedCases, deaths: outbreak.headline.confirmedDeaths });
  });
  it('makes periods of about a week that follow each other without a gap', () => {
    const periods = weeklyPeriods();
    expect(periods.length).toBeGreaterThanOrEqual(2);
    periods.forEach((p, i) => {
      expect(Math.abs(p.days - 7)).toBeLessThanOrEqual(2);
      expect(p.perDay).toBe(Math.round(p.newCases / p.days));
      if (i > 0) expect(periods[i - 1]!.from).toBe(p.to);
    });
    const added = periods.reduce((sum, p) => sum + p.newCases, 0);
    expect(added).toBe(HISTORY.at(-1)!.cases - HISTORY.find((p) => p.asOf === periods.at(-1)!.from)!.cases);
  });
  it('divides by the real number of days', () => {
    const [p] = weeklyPeriods([
      { asOf: '2026-12-01', cases: 100, deaths: 10 },
      { asOf: '2026-12-09', cases: 180, deaths: 30 },
    ]);
    expect(p).toMatchObject({ days: 8, newCases: 80, newDeaths: 20, perDay: 10 });
  });
  it('never accepts a falling total or dates out of order', () => {
    const bad = { country: 'CD', points: [{ asOf: '2026-12-01', cases: 5, deaths: 1 }, { asOf: '2026-12-02', cases: 4, deaths: 1 }] };
    expect(historySchema.safeParse(bad).success).toBe(false);
  });
});

describe('adding new figures to the history', () => {
  const file = readFileSync(FILE, 'utf8');
  const next = { headline: { country: 'CD', asOf: '2099-01-01', confirmedCases: 999_999, confirmedDeaths: 99_999 } };
  it('adds one line and leaves the rest of the file as it is', () => {
    expect(withHeadline(file, outbreak)).toBe(file);
    const lines = withHeadline(file, next).split('\n');
    expect(lines).toHaveLength(file.split('\n').length + 1);
    expect(lines.join('\n')).toContain('{"asOf": "2099-01-01", "cases": 999999, "deaths": 99999}');
  });
  it('replaces the totals of the same date', () => {
    expect(withPoint([{ asOf: '2026-12-01', cases: 5, deaths: 1 }], { asOf: '2026-12-01', cases: 6, deaths: 1 })).toEqual([{ asOf: '2026-12-01', cases: 6, deaths: 1 }]);
  });
  it('ignores a headline about another country, or totals that fall', () => {
    expect(withHeadline(file, { headline: { ...next.headline, country: 'KE' } })).toBe(file);
    expect(withHeadline(file, { headline: { ...next.headline, confirmedCases: 1 } })).toBe(file);
  });
});
