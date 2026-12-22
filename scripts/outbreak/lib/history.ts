/** Adds the headline totals to src/data/figures-history.json, which /figures/ is worked out from. */
import { withPoint, type Point } from '../../../src/lib/figures';

interface HistoryFile {
  $comment: string;
  country: string;
  points: Point[];
}

/** The history file's new text. Unchanged when the headline is not about DR Congo or would make a total fall. */
export function withHeadline(file: string, outbreak: unknown): string {
  const history = JSON.parse(file) as HistoryFile;
  const { headline } = outbreak as { headline: { country: string; asOf: string; confirmedCases: number; confirmedDeaths: number } };
  if (headline.country !== history.country) return file;
  const points = withPoint(history.points, { asOf: headline.asOf, cases: headline.confirmedCases, deaths: headline.confirmedDeaths });
  if (points.some((p, i) => i > 0 && (p.cases < points[i - 1]!.cases || p.deaths < points[i - 1]!.deaths))) return file;
  const rows = points.map((p) => `    ${JSON.stringify(p).replace(/([:,])/g, '$1 ').replace(/"asOf": "([^"]+)"/, '"asOf": "$1"')}`);
  return `{\n  "$comment": ${JSON.stringify(history.$comment)},\n  "country": ${JSON.stringify(history.country)},\n  "points": [\n${rows.join(',\n')}\n  ]\n}\n`;
}
