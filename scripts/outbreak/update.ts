/**
 * Keeps the outbreak figures in src/data/outbreak.json current.
 *
 *   npm run outbreak                    read the official sources, check them, update the files
 *   npm run outbreak -- --dry           read and report, change nothing
 *   npm run outbreak -- --page=FILE     read a saved copy of the CDC page instead
 *   npm run outbreak -- --report=FILE   also write the report to a file
 *   npm run outbreak -- --drc-pdf=FILE  read a saved DR Congo report (PDF) instead;
 *                                       changes nothing, as the report's address is unknown
 *
 * Two official sources are read:
 *   - the DR Congo Ministry of Health's daily situation report (lib/drc.ts),
 *     for the DR Congo figures;
 *   - the US CDC page "Ebola Outbreak: Current Situation" (lib/cdc.ts), for
 *     every country, including DR Congo.
 * The newest figures that pass every check in lib/plan.ts are published. A
 * source that fails a check changes nothing, but does not stop the other.
 *
 * The job runs every few hours (.github/workflows/outbreak.yml). Whenever a
 * person is needed (a check failed, a source changed its wording, or the
 * DR Congo figures have not moved for days), it explains why and ends with
 * exit code 1 so that an issue is opened. Figures a few days old are better
 * than wrong ones.
 */
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fetchBytes, fetchText } from '../news/lib/fetchers';
import { CDC_URL, parseCdcSituation } from './lib/cdc';
import { DRC_FEED_URL, findLatestReport, parseDrcReport, pdfText, type DrcReport } from './lib/drc';
import { planAll, type CombinedPlan } from './lib/plan';
import type { Reading } from './lib/reading';
import { updateSourceDates, updateSourceVersion } from './lib/sources-file';
import { withHeadline } from './lib/history';

export const OUTBREAK_PATH = 'src/data/outbreak.json';
export const SOURCES_PATH = 'src/data/sources.ts';
/** Every total the site has published, for the week-by-week page (/figures/). */
export const HISTORY_PATH = 'src/data/figures-history.json';

/**
 * The ministry publishes a report every day and the CDC every few days. If
 * the DR Congo figures on the site are older than this, a person is told.
 */
const STALE_AFTER_DAYS = 5;

/** What happened when a source was read: its reading, or why there is none. */
interface Attempt {
  name: string;
  url: string;
  reading?: Reading;
  /** It could not be reached: worth a note, as it is usually temporary. */
  unreachable?: string;
  /** It was reached but not understood: someone must fix the reading script. */
  misunderstood?: string;
}

const why = (error: unknown) => (error instanceof Error ? error.message : String(error));

async function readDrc(pdfFile: string | undefined): Promise<Attempt> {
  const name = 'DR Congo Ministry of Health: latest situation report';
  let report: DrcReport;
  let text: string;
  try {
    if (pdfFile) {
      text = await pdfText(new Uint8Array(readFileSync(pdfFile)));
      const number = Number(/SitRep\s*N\s*[°º]?\s*(\d+)/i.exec(text)?.[1]);
      report = { number, url: 'https://insp.cd/', pdfUrl: pdfFile };
    } else {
      let feed: string;
      try {
        feed = await fetchText(DRC_FEED_URL, { timeoutMs: 30_000 });
      } catch (error) {
        return { name, url: DRC_FEED_URL, unreachable: why(error) };
      }
      report = findLatestReport(feed);
      let bytes: Uint8Array;
      try {
        bytes = await fetchBytes(report.pdfUrl, { timeoutMs: 60_000 });
      } catch (error) {
        return { name, url: report.pdfUrl, unreachable: why(error) };
      }
      text = await pdfText(bytes);
    }
  } catch (error) {
    return { name, url: DRC_FEED_URL, misunderstood: `${why(error)} The reading script may need a small fix (scripts/outbreak/lib/drc.ts).` };
  }
  try {
    return { name: `DR Congo Ministry of Health: situation report ${report.number}`, url: report.url, reading: parseDrcReport(text, report) };
  } catch (error) {
    return { name, url: report.url, misunderstood: `${why(error)} The reading script may need a small fix (scripts/outbreak/lib/drc.ts).` };
  }
}

async function readCdc(pageFile: string | undefined): Promise<Attempt> {
  const name = 'CDC: Ebola Outbreak: Current Situation';
  let html: string;
  try {
    html = pageFile ? readFileSync(pageFile, 'utf8') : await fetchText(CDC_URL, { timeoutMs: 30_000 });
  } catch (error) {
    return { name, url: CDC_URL, unreachable: why(error) };
  }
  try {
    return { name, url: CDC_URL, reading: parseCdcSituation(html) };
  } catch (error) {
    return { name, url: CDC_URL, misunderstood: `${why(error)} The page has probably changed its wording. The reading script needs a small fix (scripts/outbreak/lib/cdc.ts).` };
  }
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

function report(title: string, attempts: Attempt[], combined: CombinedPlan | undefined, problems: string[]): string {
  const parts = [title, ''];
  for (const attempt of attempts) {
    const source = `[${attempt.name}](${attempt.url})`;
    if (attempt.reading) parts.push(`- Read ${source}: figures as of ${attempt.reading.asOf}.`);
    else if (attempt.unreachable) parts.push(`- Could not reach ${source}: ${attempt.unreachable}`);
    else parts.push(`- Could not understand ${source}.`);
  }
  const all = combined?.sources ?? [];
  const changes = all.filter((s) => s.applied).flatMap((s) => s.plan.changes);
  if (changes.length > 0) {
    parts.push('', '### What changed', '', '| What | From | To |', '| --- | --- | --- |');
    parts.push(...changes.map((c) => `| ${c.what} | ${c.from} | ${c.to} |`));
  }
  const quotes = all.flatMap((s) => s.plan.quotes);
  if (quotes.length > 0) parts.push('', '### Read from the sources', '', ...quotes.map((q) => `- ${q}`));
  if (problems.length > 0) {
    parts.push('', '### Needs a person', '', ...problems.map((p) => `- ${p}`));
    parts.push('', 'Figures that failed a check were not published. Please check the source and, if needed, update the figures on the editing page.');
  }
  const notes = all.flatMap((s) => s.plan.notes);
  if (notes.length > 0) parts.push('', '### Worth a look', '', ...notes.map((n) => `- ${n}`));
  return parts.join('\n');
}

/** Tells the GitHub job what happened, so it can commit or open an issue. */
function tellGitHub(values: Record<string, string>): void {
  const file = process.env.GITHUB_OUTPUT;
  if (!file) return;
  appendFileSync(file, Object.entries(values).map(([key, value]) => `${key}=${value}`).join('\n') + '\n');
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const arg = (prefix: string) => args.find((a) => a.startsWith(prefix))?.slice(prefix.length);
  const dry = args.includes('--dry') || arg('--drc-pdf=') !== undefined;
  const reportFile = arg('--report=');
  const today = new Date().toISOString().slice(0, 10);

  const finish = (text: string) => {
    console.log(text);
    if (reportFile) writeFileSync(reportFile, text + '\n');
    const summary = process.env.GITHUB_STEP_SUMMARY;
    if (summary) appendFileSync(summary, text + '\n');
  };

  // The ministry first: on the same date, its figures come before the CDC's copy.
  const attempts = [await readDrc(arg('--drc-pdf=')), await readCdc(arg('--page='))];
  const readings = attempts.flatMap((a) => (a.reading ? [a.reading] : []));
  const problems = attempts.flatMap((a) => (a.misunderstood ? [`${a.name}: ${a.misunderstood}`] : []));

  const raw: unknown = JSON.parse(readFileSync(OUTBREAK_PATH, 'utf8'));
  const combined = readings.length > 0 ? planAll(raw, readings, today) : undefined;
  for (const { reading, plan } of combined?.sources ?? []) {
    problems.push(...plan.problems.map((p) => `${reading.label}: ${p}`));
  }

  // A source can fail quietly for days (a site that blocks the job, a report
  // that is no longer published). Old headline figures are the sign of it.
  const headline = ((combined?.data ?? raw) as { headline: { asOf: string } }).headline;
  const age = daysBetween(headline.asOf, today);
  if (age > STALE_AFTER_DAYS) {
    problems.push(`The headline figures on the site are dated ${headline.asOf}, ${age} days ago: no source had newer figures that passed every check.`);
  }

  const changed = combined?.data !== undefined;
  if (changed && !dry) {
    writeFileSync(OUTBREAK_PATH, JSON.stringify(combined!.data, null, 2) + '\n');
    writeFileSync(HISTORY_PATH, withHeadline(readFileSync(HISTORY_PATH, 'utf8'), combined!.data));
    // The source under a figure must not look older than the figure itself,
    // and must link to the report the figure was read from.
    let sources = readFileSync(SOURCES_PATH, 'utf8');
    for (const { reading, applied } of combined!.sources) {
      if (!applied) continue;
      sources = updateSourceDates(sources, reading.sourceId, { published: reading.entry.published, checked: today });
      if (reading.entry.version) sources = updateSourceVersion(sources, reading.sourceId, reading.entry.version);
    }
    writeFileSync(SOURCES_PATH, sources);
  }

  const title = changed
    ? dry ? '## Outbreak figures: ready to update (dry run)' : '## Outbreak figures updated'
    : problems.length > 0 ? '## Outbreak figures need a check'
    : readings.length === 0 ? '## Outbreak figures: no source could be reached (tried again at the next run)'
    : '## Outbreak figures: nothing new';
  finish(report(title, attempts, combined, problems));
  tellGitHub({
    changed: String(changed && !dry),
    problems: String(problems.length > 0),
    summary: changed ? combined!.summary : title.replace(/^## /, ''),
  });
  return problems.length > 0 ? 1 : 0;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error);
    process.exit(1);
  },
);
