/**
 * Decides what, if anything, to change in src/data/outbreak.json after
 * reading the official sources (the CDC page, the DR Congo Ministry of
 * Health's daily report).
 *
 * This is where the site is protected from a bad reading. Each source is
 * checked on its own: its figures are published only if they pass every
 * check below; otherwise nothing from that source is written and the job
 * reports the problem for a person to look at. Old figures are better than
 * wrong ones.
 *
 * When two sources give figures for the same date, the ones already
 * published stand: a different source does not overwrite them, it is only
 * reported if it disagrees. The ministry's report is read first, so on the
 * same day its figures come before the CDC's copy of them.
 */
import { countryName } from '../../../src/i18n/countries';
import { parseOutbreak, type Outbreak } from '../../../src/data/outbreak';
import type { CountryReading, Reading } from './reading';

/**
 * A jump larger than this in one update is treated as a misreading rather
 * than news: the job stops and asks for a person instead of publishing it.
 */
const MAX_JUMP_SHARE = 0.25;
const MAX_JUMP_IGNORED_BELOW = 50;

export interface Change {
  what: string;
  from: string;
  to: string;
}

export interface Plan {
  /** The file as it should be written, or undefined when nothing changes. */
  data?: unknown;
  changes: Change[];
  /** Reasons not to publish. Any problem means nothing is written. */
  problems: string[];
  /** Things a person should look at, which do not stop an update. */
  notes: string[];
  /** The sentences the figures were read from. */
  quotes: string[];
  /** One line for the commit message. */
  summary: string;
}

const name = (iso: string) => countryName('en', iso);
const number = (value: number) => value.toLocaleString('en-GB');

function jumpTooBig(from: number, to: number): boolean {
  const jump = to - from;
  return jump > MAX_JUMP_IGNORED_BELOW && jump > from * MAX_JUMP_SHARE;
}

/** Checks one country's figures against what is published today. */
function checkFigures(
  iso: string,
  what: string,
  published: { confirmedCases: number; confirmedDeaths: number },
  reading: CountryReading,
  problems: string[],
): boolean {
  const where = name(iso);
  let fine = true;
  if (reading.confirmedDeaths > reading.confirmedCases) {
    problems.push(`${where}: ${what} reads ${number(reading.confirmedDeaths)} deaths but only ${number(reading.confirmedCases)} cases.`);
    fine = false;
  }
  // Cumulative totals only ever rise, so a lower number means a misreading.
  if (reading.confirmedCases < published.confirmedCases) {
    problems.push(`${where}: ${what} reads ${number(reading.confirmedCases)} cases, fewer than the ${number(published.confirmedCases)} already published.`);
    fine = false;
  }
  if (reading.confirmedDeaths < published.confirmedDeaths) {
    problems.push(`${where}: ${what} reads ${number(reading.confirmedDeaths)} deaths, fewer than the ${number(published.confirmedDeaths)} already published.`);
    fine = false;
  }
  if (jumpTooBig(published.confirmedCases, reading.confirmedCases)) {
    problems.push(`${where}: cases jump from ${number(published.confirmedCases)} to ${number(reading.confirmedCases)} in one update; please check ${what}.`);
    fine = false;
  }
  if (jumpTooBig(published.confirmedDeaths, reading.confirmedDeaths)) {
    problems.push(`${where}: deaths jump from ${number(published.confirmedDeaths)} to ${number(reading.confirmedDeaths)} in one update; please check ${what}.`);
    fine = false;
  }
  return fine;
}

interface RawFigures {
  confirmedCases: number;
  confirmedDeaths: number;
  asOf: string;
  source: string;
}

/** Writes new figures into one part of the file and records what changed. */
function applyFigures(target: RawFigures, reading: CountryReading, asOf: string, sourceId: string, where: string, changes: Change[]): void {
  if (target.confirmedCases !== reading.confirmedCases) {
    changes.push({ what: `${where} cases`, from: number(target.confirmedCases), to: number(reading.confirmedCases) });
    target.confirmedCases = reading.confirmedCases;
  }
  if (target.confirmedDeaths !== reading.confirmedDeaths) {
    changes.push({ what: `${where} deaths`, from: number(target.confirmedDeaths), to: number(reading.confirmedDeaths) });
    target.confirmedDeaths = reading.confirmedDeaths;
  }
  if (target.asOf !== asOf) {
    changes.push({ what: `${where} figures dated`, from: target.asOf, to: asOf });
    target.asOf = asOf;
  }
  if (target.source !== sourceId) {
    changes.push({ what: `${where} source`, from: target.source, to: sourceId });
    target.source = sourceId;
  }
}

interface RawOutbreak {
  headline: RawFigures & { country: string };
  countries: { iso: string; status: string; figures?: RawFigures }[];
}

/**
 * `today` is the date the job runs, used to refuse figures dated in the
 * future (a sign the source or our reading is wrong).
 */
export function planUpdate(raw: unknown, reading: Reading, today: string): Plan {
  const current: Outbreak = parseOutbreak(raw);
  const data = JSON.parse(JSON.stringify(raw)) as RawOutbreak;
  const changes: Change[] = [];
  const problems: string[] = [];
  const notes: string[] = [...reading.notes];
  const quotes: string[] = [];

  const what = reading.what;
  if (reading.asOf > today) {
    problems.push(`The figures on ${what} are dated ${reading.asOf}, which is in the future.`);
    return { changes, problems, notes, quotes, summary: 'Outbreak figures: dated in the future' };
  }

  const readingFor = (iso: string) => reading.countries.find((c) => c.iso === iso);

  // Countries listed by the source that the site does not show. Adding one
  // also means choosing its status on the map, so a person does that.
  for (const country of reading.countries) {
    if (!current.countries.some((c) => c.iso === country.iso)) {
      notes.push(`${name(country.iso)} is listed on ${what} (${country.quote}) but not on the site.`);
    }
  }

  for (const country of current.countries) {
    if (reading.covers && !reading.covers.includes(country.iso)) continue;
    const where = name(country.iso);
    const published =
      country.iso === current.headline.country && !country.figures ? current.headline : country.figures;
    if (!published) continue; // No figures published for this country, so nothing to keep current.

    // An outbreak declared over does not get new figures; its numbers are history.
    if (country.status === 'ended') {
      const found = readingFor(country.iso);
      if (found && (found.confirmedCases !== published.confirmedCases || found.confirmedDeaths !== published.confirmedDeaths)) {
        notes.push(`${where}'s outbreak is marked as over, but ${what} now reads ${found.quote}. Left unchanged.`);
      }
      continue;
    }

    const found = readingFor(country.iso);
    if (!found) {
      problems.push(`${where}: no figures could be read from ${what}.`);
      continue;
    }
    if (reading.asOf < published.asOf) {
      notes.push(`${where}: the figures on ${what} (${reading.asOf}) are older than the published ones (${published.asOf}). Left unchanged.`);
      continue;
    }
    const same = found.confirmedCases === published.confirmedCases && found.confirmedDeaths === published.confirmedDeaths;
    if (reading.asOf === published.asOf && (same || published.source !== reading.sourceId)) {
      // Nothing newer. Figures from another source for the same date stand.
      if (!same) {
        notes.push(`${where}: ${what} gives ${found.quote} for ${reading.asOf}; the site keeps the figures from ${published.source} for that date (${number(published.confirmedCases)} cases, ${number(published.confirmedDeaths)} deaths).`);
      }
      continue;
    }
    if (!checkFigures(country.iso, what, published, found, problems)) continue;

    quotes.push(found.quote);
    const target =
      country.iso === current.headline.country && !country.figures
        ? data.headline
        : data.countries.find((c) => c.iso === country.iso)!.figures!;
    applyFigures(target, found, reading.asOf, reading.sourceId, where, changes);
  }

  if (problems.length > 0 || changes.length === 0) {
    return { changes, problems, notes, quotes, summary: problems.length > 0 ? 'Outbreak figures need a check' : 'Outbreak figures: nothing new' };
  }

  // Never write a file the site would refuse to build.
  try {
    parseOutbreak(data);
  } catch (error) {
    problems.push(`The updated file would be invalid: ${error instanceof Error ? error.message : String(error)}`);
    return { changes, problems, notes, quotes, summary: 'Outbreak figures need a check' };
  }

  return { data, changes, problems, notes, quotes, summary: summaryFor(data, [reading]) };
}

/** The commit message's first line: the headline figures and whose they are. */
function summaryFor(data: RawOutbreak, readings: readonly Reading[]): string {
  const headline = data.headline;
  const label = readings.find((r) => r.sourceId === headline.source)?.label ?? headline.source;
  return `Outbreak figures: ${name(headline.country)} ${number(headline.confirmedCases)} cases, ${number(headline.confirmedDeaths)} deaths (${label}, ${headline.asOf})`;
}

export interface SourcePlan {
  reading: Reading;
  plan: Plan;
  /** Whether this source's figures were written. */
  applied: boolean;
}

export interface CombinedPlan {
  /** The file as it should be written, or undefined when nothing changes. */
  data?: unknown;
  sources: SourcePlan[];
  /** One line for the commit message. */
  summary: string;
}

/**
 * Checks each reading in turn against the file as the readings before it
 * left it. A source whose figures fail a check changes nothing, but does not
 * stop the others.
 */
export function planAll(raw: unknown, readings: readonly Reading[], today: string): CombinedPlan {
  let data = raw;
  const sources: SourcePlan[] = [];
  for (const reading of readings) {
    const plan = planUpdate(data, reading, today);
    const applied = plan.data !== undefined && plan.problems.length === 0;
    if (applied) data = plan.data;
    sources.push({ reading, plan, applied });
  }
  const last = sources.filter((s) => s.applied).at(-1);
  return last
    ? { data, sources, summary: summaryFor(data as RawOutbreak, readings) }
    : { sources, summary: sources.some((s) => s.plan.problems.length > 0) ? 'Outbreak figures need a check' : 'Outbreak figures: nothing new' };
}
