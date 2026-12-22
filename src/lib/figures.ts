/**
 * The outbreak week by week (/figures/), worked out from the official totals
 * the site has recorded (src/data/figures-history.json). Nothing is
 * estimated: each period runs between two dates with published totals, as
 * close to seven days apart as those dates allow, and its average is divided
 * by the real number of days.
 */
import { z } from 'astro/zod';
import raw from '../data/figures-history.json' with { type: 'json' };

export interface Point {
  /** The date the totals refer to (YYYY-MM-DD). */
  asOf: string;
  cases: number;
  deaths: number;
}

export interface Period {
  from: string;
  to: string;
  days: number;
  newCases: number;
  newDeaths: number;
  /** New cases a day, rounded to a whole number. */
  perDay: number;
  totalCases: number;
  totalDeaths: number;
}

const pointSchema = z.object({
  asOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cases: z.number().int().nonnegative(),
  deaths: z.number().int().nonnegative(),
});
export const historySchema = z
  .object({ country: z.literal('CD'), points: z.array(pointSchema).min(2) })
  .refine(({ points }) => points.every((p, i) => i === 0 || (p.asOf > points[i - 1]!.asOf && p.cases >= points[i - 1]!.cases && p.deaths >= points[i - 1]!.deaths)), {
    message: 'Dates must be in order and totals may never fall',
  });

export const HISTORY: Point[] = historySchema.parse(raw).points;

const DAY = 86_400_000;
const time = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const daysBetween = (from: string, to: string) => Math.round((time(to) - time(from)) / DAY);

/** A period may be up to this many days shorter or longer than a week. */
const TOLERANCE = 2;

/** Weekly periods, newest first, counted back from the latest totals. */
export function weeklyPeriods(points: readonly Point[] = HISTORY): Period[] {
  const periods: Period[] = [];
  let end = points.at(-1);
  while (end) {
    const to: Point = end;
    // The date closest to a week earlier; of two equally close, the earlier one.
    const from: Point | undefined = points
      .filter((p) => p.asOf < to.asOf && Math.abs(daysBetween(p.asOf, to.asOf) - 7) <= TOLERANCE)
      .sort((a, b) => Math.abs(daysBetween(a.asOf, to.asOf) - 7) - Math.abs(daysBetween(b.asOf, to.asOf) - 7) || a.asOf.localeCompare(b.asOf))[0];
    if (!from) break;
    const days = daysBetween(from.asOf, to.asOf);
    periods.push({
      from: from.asOf,
      to: to.asOf,
      days,
      newCases: to.cases - from.cases,
      newDeaths: to.deaths - from.deaths,
      perDay: Math.round((to.cases - from.cases) / days),
      totalCases: to.cases,
      totalDeaths: to.deaths,
    });
    end = from;
  }
  return periods;
}

/** The history with today's totals added, or with that date's totals replaced. */
export function withPoint(points: readonly Point[], point: Point): Point[] {
  return [...points.filter((p) => p.asOf !== point.asOf), point].sort((a, b) => a.asOf.localeCompare(b.asOf));
}
