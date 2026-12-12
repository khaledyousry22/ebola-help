/**
 * The job that keeps the outbreak figures current (scripts/outbreak/).
 *
 * These tests are the safety net around a figure published without a person
 * looking at it: the reading of each official source (the CDC page, the
 * DR Congo Ministry of Health's daily report), and every check that stops a
 * bad reading from reaching the site.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// A fixed copy of src/data/outbreak.json from before the figures in the saved
// CDC page. The live file changes every time the job publishes, and the job
// runs these tests right after writing it, so the tests must not depend on it.
import raw from '../fixtures/outbreak-published.json' with { type: 'json' };
import { parseOutbreak } from '../../src/data/outbreak';
import { CDC_SOURCE_ID, parseCdcSituation, readAsOfDates, type CdcReading } from '../../scripts/outbreak/lib/cdc';
import { DRC_SOURCE_ID, findLatestReport, frenchDate, parseDrcReport, parseFrenchDate, type DrcReading } from '../../scripts/outbreak/lib/drc';
import { planAll, planUpdate } from '../../scripts/outbreak/lib/plan';
import { updateSourceDates, updateSourceVersion } from '../../scripts/outbreak/lib/sources-file';

const page = readFileSync('tests/fixtures/cdc-situation.html', 'utf8');
const reading = parseCdcSituation(page);
const figuresFor = (data: CdcReading, iso: string) => data.countries.find((c) => c.iso === iso)!;

/** The published file, with figures a few days older than the page's. */
const published = () => {
  const data = JSON.parse(JSON.stringify(raw)) as typeof raw;
  data.headline = { ...data.headline, confirmedCases: 9637, confirmedDeaths: 4646, asOf: '2026-10-19', source: 'drcSitrep158' };
  return data;
};

const readingWith = (iso: string, changes: Partial<ReturnType<typeof figuresFor>>): CdcReading => ({
  ...reading,
  countries: reading.countries.map((c) => (c.iso === iso ? { ...c, ...changes } : c)),
});

describe('reading the CDC page', () => {
  it('reads the date the figures refer to', () => {
    expect(reading.asOf).toBe('2026-10-21');
  });

  it('reads each country, not the combined total', () => {
    expect(figuresFor(reading, 'CD')).toMatchObject({ confirmedCases: 9704, confirmedDeaths: 4687 });
    expect(figuresFor(reading, 'KE')).toMatchObject({ confirmedCases: 9, confirmedDeaths: 1 });
    expect(figuresFor(reading, 'NG')).toMatchObject({ confirmedCases: 1, confirmedDeaths: 0 });
    expect(figuresFor(reading, 'UG')).toMatchObject({ confirmedCases: 20, confirmedDeaths: 2 });
  });

  it('keeps the words each figure was read from', () => {
    expect(figuresFor(reading, 'CD').quote).toBe('Democratic Republic of the Congo: 9,704 confirmed cases, 4,687 confirmed deaths');
  });

  it('notices a country the site does not list', () => {
    expect(figuresFor(reading, 'FR')).toMatchObject({ confirmedCases: 1 });
  });

  it('never reads the DR Congo as the Republic of the Congo', () => {
    expect(reading.countries.some((c) => c.iso === 'CG')).toBe(false);
  });

  it('refuses a page that is not the one we expect', () => {
    expect(() => parseCdcSituation('<html><body><p>Service unavailable</p></body></html>')).toThrow(/confirmed cases/);
  });

  it('refuses a page with no date', () => {
    expect(() => parseCdcSituation('<p>Kenya</p><p>9 confirmed cases 1 confirmed death</p>')).toThrow(/which date/);
  });

  it('reads dates written in several ways, oldest first', () => {
    expect(readAsOfDates('as of Oct. 21, 2026 ... as of September 3, 2026')).toEqual(['2026-09-03', '2026-10-21']);
    expect(readAsOfDates('as of Feb. 31, 2026')).toEqual([]);
  });
});

describe('deciding what to publish', () => {
  it('updates the figures, their date and their source', () => {
    const plan = planUpdate(published(), reading, '2026-10-24');
    expect(plan.problems).toEqual([]);
    const updated = parseOutbreak(plan.data);
    expect(updated.headline).toMatchObject({ confirmedCases: 9704, confirmedDeaths: 4687, asOf: '2026-10-21', source: CDC_SOURCE_ID });
    expect(updated.countries.find((c) => c.iso === 'KE')!.figures).toMatchObject({ confirmedCases: 9, confirmedDeaths: 1, asOf: '2026-10-21' });
    expect(plan.summary).toBe('Outbreak figures: Democratic Republic of the Congo 9,704 cases, 4,687 deaths (CDC, 2026-10-21)');
  });

  it('changes nothing when the page says the same as the site', () => {
    const plan = planUpdate(planUpdate(published(), reading, '2026-10-24').data, reading, '2026-10-24');
    expect(plan.data).toBeUndefined();
    expect(plan.changes).toEqual([]);
  });

  it('refuses figures lower than the ones already published', () => {
    const plan = planUpdate(published(), readingWith('CD', { confirmedCases: 9000 }), '2026-10-24');
    expect(plan.data).toBeUndefined();
    expect(plan.problems.join(' ')).toMatch(/fewer than the 9,637 already published/);
  });

  it('refuses more deaths than cases', () => {
    const plan = planUpdate(published(), readingWith('KE', { confirmedDeaths: 50 }), '2026-10-24');
    expect(plan.data).toBeUndefined();
    expect(plan.problems.join(' ')).toMatch(/deaths but only/);
  });

  it('refuses a jump too large to be one update', () => {
    const plan = planUpdate(published(), readingWith('CD', { confirmedCases: 99_000 }), '2026-10-24');
    expect(plan.data).toBeUndefined();
    expect(plan.problems.join(' ')).toMatch(/jump from 9,637 to 99,000/);
  });

  it('refuses figures dated in the future', () => {
    const plan = planUpdate(published(), { ...reading, asOf: '2026-12-01' }, '2026-10-24');
    expect(plan.data).toBeUndefined();
    expect(plan.problems.join(' ')).toMatch(/in the future/);
  });

  it('refuses to publish when a country could not be read', () => {
    const plan = planUpdate(published(), { ...reading, countries: reading.countries.filter((c) => c.iso !== 'KE') }, '2026-10-24');
    expect(plan.data).toBeUndefined();
    expect(plan.problems.join(' ')).toMatch(/Kenya: no figures could be read/);
  });

  it('leaves older figures alone and says so', () => {
    const plan = planUpdate(published(), { ...reading, asOf: '2026-10-01' }, '2026-10-24');
    expect(plan.data).toBeUndefined();
    expect(plan.notes.join(' ')).toMatch(/older than the published ones/);
  });

  it('does not change a country whose outbreak is over, but reports it', () => {
    const plan = planUpdate(published(), readingWith('UG', { confirmedCases: 25, quote: 'Uganda: 25 confirmed cases, 2 confirmed deaths' }), '2026-10-24');
    const updated = parseOutbreak(plan.data);
    expect(updated.countries.find((c) => c.iso === 'UG')!.figures!.confirmedCases).toBe(20);
    expect(plan.notes.join(' ')).toMatch(/marked as over/);
  });

  it('reports a country on the page that the site does not show', () => {
    const plan = planUpdate(published(), reading, '2026-10-24');
    expect(plan.notes.join(' ')).toMatch(/France is listed on the CDC page/);
  });
});

describe('the dates of the source', () => {
  const sources = readFileSync('src/data/sources.ts', 'utf8');

  it('updates only the dates of the source used', () => {
    const updated = updateSourceDates(sources, CDC_SOURCE_ID, { published: '2026-10-21', checked: '2026-10-24' });
    const block = updated.slice(updated.indexOf(`\n  ${CDC_SOURCE_ID}: {`), updated.indexOf('\n  },', updated.indexOf(`\n  ${CDC_SOURCE_ID}: {`)));
    expect(block).toContain("published: '2026-10-21'");
    expect(block).toContain("checked: '2026-10-24'");
    // Every other source keeps its own dates.
    expect(updated.replace(block, '')).toBe(sources.replace(sources.slice(sources.indexOf(`\n  ${CDC_SOURCE_ID}: {`), sources.indexOf('\n  },', sources.indexOf(`\n  ${CDC_SOURCE_ID}: {`))), ''));
  });

  it('changes nothing it does not recognise', () => {
    expect(() => updateSourceDates(sources, 'someBlog', { published: '2026-10-21', checked: '2026-10-24' })).toThrow(/not found/);
  });
});

describe('reading the DR Congo Ministry of Health report', () => {
  const feed = readFileSync('tests/fixtures/drc-sitrep-feed.xml', 'utf8');
  const text = readFileSync('tests/fixtures/drc-sitrep-197.txt', 'utf8');
  const report = findLatestReport(feed);
  const drc = parseDrcReport(text, report);

  it('finds the newest report in the feed, and its PDF on the ministry site', () => {
    expect(report).toEqual({
      number: 197,
      url: 'https://insp.cd/sitrep-n197-mve-bdbv-27-11-2026/',
      pdfUrl: 'https://insp.cd/wp-content/uploads/2026/11/SitRep_N197_27-11-2026_corrigee_VF.pdf',
    });
  });

  it('refuses a PDF that is not on the ministry site', () => {
    const elsewhere = feed.replace(/pdfemb-data=[A-Za-z0-9_-]+/g, `pdfemb-data=${Buffer.from(JSON.stringify({ url: 'https://example.com/SitRep_N197.pdf' })).toString('base64url')}`);
    expect(() => findLatestReport(elsewhere)).toThrow(/not on insp.cd/);
  });

  it('refuses a feed without reports', () => {
    expect(() => findLatestReport('<rss><channel><title>Erreur</title></channel></rss>')).toThrow(/no reports/);
  });

  it('reads the date, the totals and the sentence they come from', () => {
    expect(drc.asOf).toBe('2026-11-27');
    expect(drc.countries).toEqual([
      expect.objectContaining({ iso: 'CD', confirmedCases: 12254, confirmedDeaths: 6025, quote: 'SitRep N°197: la RDC a enregistré 12254 cas confirmés, dont 6025 décès' }),
    ]);
    expect(drc.covers).toEqual(['CD']);
  });

  it('links the figures to the report they come from', () => {
    expect(drc.entry).toEqual({
      published: '2026-11-28',
      version: { lang: 'fr', title: 'Rapport de situation de la maladie à virus Ebola, SitRep N°197 (27 novembre 2026)', url: report.url },
    });
  });

  it('reads numbers written with spaces between thousands', () => {
    const spaced = text.replace('12254 cas confirmés, dont 6025 décès', '12 254 cas confirmés, dont 6 025 décès');
    expect(parseDrcReport(spaced, report).countries[0]).toMatchObject({ confirmedCases: 12254, confirmedDeaths: 6025 });
  });

  it('reads the wording the ministry uses since 7 December 2026', () => {
    const reworded = text.replace(
      "Depuis le début de l'épidémie, la RDC a enregistré 12254 cas confirmés, dont 6025 décès,",
      'Depuis le début de l’épidémie, 12 254 cas confirmés, dont 6 025 décès, ont été enregistrés,',
    );
    expect(reworded).not.toContain('la RDC a enregistré');
    expect(parseDrcReport(reworded, report).countries[0]).toMatchObject({ confirmedCases: 12254, confirmedDeaths: 6025 });
  });

  it('refuses totals that the table does not confirm', () => {
    const typo = text.replace('12254 cas confirmés', '11254 cas confirmés');
    expect(() => parseDrcReport(typo, report)).toThrow(/no "Total" row/);
  });

  it('refuses a report other than the one the feed lists', () => {
    expect(() => parseDrcReport(text, { ...report, number: 198 })).toThrow(/feed lists report 198/);
  });

  it('refuses a report whose two dates disagree', () => {
    expect(() => parseDrcReport(text.replace('Date de rapportage : 27 novembre', 'Date de rapportage : 26 novembre'), report)).toThrow(/heading is dated/);
  });

  it('refuses a report whose wording has changed', () => {
    expect(() => parseDrcReport(text.replace('la RDC a enregistré', 'la RDC compte'), report)).toThrow(/wording has probably changed/);
    expect(() => parseDrcReport('Service indisponible', report)).toThrow(/SitRep/);
  });

  it('reads and writes dates the French way', () => {
    expect(parseFrenchDate('1er décembre 2026')).toBe('2026-12-01');
    expect(parseFrenchDate('27 Novembre 2026')).toBe('2026-11-27');
    expect(parseFrenchDate('31 novembre 2026')).toBeUndefined();
    expect(frenchDate('2026-12-01')).toBe('1er décembre 2026');
    expect(frenchDate('2026-08-15')).toBe('15 août 2026');
  });
});

describe('deciding between the two sources', () => {
  const report = findLatestReport(readFileSync('tests/fixtures/drc-sitrep-feed.xml', 'utf8'));
  const base = parseDrcReport(readFileSync('tests/fixtures/drc-sitrep-197.txt', 'utf8'), report);
  /** A ministry report with other figures and another date. */
  const ministry = (asOf: string, confirmedCases: number, confirmedDeaths: number): DrcReading => ({
    ...base,
    asOf,
    countries: [{ ...base.countries[0]!, confirmedCases, confirmedDeaths, quote: `la RDC a enregistré ${confirmedCases} cas confirmés, dont ${confirmedDeaths} décès` }],
  });
  const withHeadline = (headline: Partial<ReturnType<typeof published>['headline']>) => {
    const data = published();
    data.headline = { ...data.headline, ...headline };
    return data;
  };

  it('publishes the newest figures, wherever they come from', () => {
    const combined = planAll(published(), [ministry('2026-10-22', 9800, 4700), reading], '2026-10-24');
    const updated = parseOutbreak(combined.data);
    expect(updated.headline).toMatchObject({ confirmedCases: 9800, confirmedDeaths: 4700, asOf: '2026-10-22', source: DRC_SOURCE_ID });
    // Kenya comes only from the CDC page, which is still read.
    expect(updated.countries.find((c) => c.iso === 'KE')!.figures).toMatchObject({ asOf: '2026-10-21', source: CDC_SOURCE_ID });
    expect(combined.sources.map((s) => s.applied)).toEqual([true, true]);
    expect(combined.sources[1]!.plan.notes.join(' ')).toMatch(/the CDC page \(2026-10-21\) are older/);
    expect(combined.summary).toBe('Outbreak figures: Democratic Republic of the Congo 9,800 cases, 4,700 deaths (DR Congo Ministry of Health, 2026-10-22)');
  });

  it('is not held back by a typo in the other source', () => {
    // The CDC page once read 11,021 instead of 12,021 for DR Congo.
    const typo = readingWith('CD', { confirmedCases: 9000 });
    const combined = planAll(published(), [ministry('2026-10-22', 9800, 4700), typo], '2026-10-24');
    expect(parseOutbreak(combined.data).headline).toMatchObject({ confirmedCases: 9800, source: DRC_SOURCE_ID });
    expect(combined.sources[1]!.plan.problems).toEqual([]);
  });

  it('does not let a failed check in one source stop the other', () => {
    const combined = planAll(published(), [ministry('2026-10-22', 9000, 4700), reading], '2026-10-24');
    expect(combined.sources[0]).toMatchObject({ applied: false });
    expect(combined.sources[0]!.plan.problems.join(' ')).toMatch(/the DR Congo Ministry of Health report reads 9,000 cases, fewer than the 9,637/);
    expect(parseOutbreak(combined.data).headline).toMatchObject({ confirmedCases: 9704, source: CDC_SOURCE_ID });
  });

  it('keeps the figures already published when another source gives others for the same date', () => {
    const combined = planAll(published(), [ministry('2026-10-21', 9710, 4690), reading], '2026-10-24');
    expect(parseOutbreak(combined.data).headline).toMatchObject({ confirmedCases: 9710, source: DRC_SOURCE_ID });
    expect(combined.sources[1]!.plan.problems).toEqual([]);
    expect(combined.sources[1]!.plan.notes.join(' ')).toMatch(/the site keeps the figures from drcSitrep for that date/);
  });

  it('keeps the source a person chose when the figures are the same', () => {
    const typed = withHeadline({ confirmedCases: 9704, confirmedDeaths: 4687, asOf: '2026-10-21', source: 'drcSitrep158' });
    const plan = planUpdate(typed, readingWith('KE', { confirmedCases: 9, confirmedDeaths: 1 }), '2026-10-24');
    expect(plan.changes.some((c) => c.what.startsWith('Democratic Republic of the Congo'))).toBe(false);
  });

  it('accepts a correction from the same source for the same date, after the usual checks', () => {
    const earlier = withHeadline({ confirmedCases: 9700, confirmedDeaths: 4680, asOf: '2026-10-21', source: CDC_SOURCE_ID });
    expect(parseOutbreak(planUpdate(earlier, reading, '2026-10-24').data).headline).toMatchObject({ confirmedCases: 9704 });
    const lower = withHeadline({ confirmedCases: 9800, confirmedDeaths: 4680, asOf: '2026-10-21', source: CDC_SOURCE_ID });
    expect(planUpdate(lower, reading, '2026-10-24').problems.join(' ')).toMatch(/fewer than the 9,800/);
  });

  it('changes nothing when neither source has anything new', () => {
    const once = planAll(published(), [ministry('2026-10-22', 9800, 4700), reading], '2026-10-24');
    const again = planAll(once.data, [ministry('2026-10-22', 9800, 4700), reading], '2026-10-24');
    expect(again.data).toBeUndefined();
    expect(again.summary).toBe('Outbreak figures: nothing new');
  });
});

describe('the title and address of the latest report', () => {
  const sources = readFileSync('src/data/sources.ts', 'utf8');
  // A report that will never exist, so the test does not depend on the live file.
  const version = { lang: 'fr', title: 'Rapport de situation de la maladie à virus Ebola, SitRep N°9999 (1er janvier 2099)', url: 'https://insp.cd/sitrep-n9999-mve-bdbv-01-01-2099/' };

  it('updates only that source', () => {
    const updated = updateSourceVersion(sources, DRC_SOURCE_ID, version);
    expect(updated).toContain(`title: '${version.title}'`);
    expect(updated).toContain(`url: '${version.url}'`);
    // Only one title and one address change.
    const changed = updated.split('\n').filter((line, i) => line !== sources.split('\n')[i]);
    expect(changed).toEqual([`        title: '${version.title}',`, `        url: '${version.url}',`]);
  });

  it('refuses text that would break the file', () => {
    expect(() => updateSourceVersion(sources, DRC_SOURCE_ID, { ...version, title: "Rapport d'urgence" })).toThrow(/Refusing/);
    expect(() => updateSourceVersion(sources, DRC_SOURCE_ID, { ...version, lang: 'en' })).toThrow(/no "en" version/);
  });
});
