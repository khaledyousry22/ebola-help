/**
 * Reads the DR Congo figures from the daily situation report ("SitRep") of
 * the Ministry of Health, published as a PDF by the Institut National de
 * Santé Publique (insp.cd), credited to `drcSitrep` in src/data/sources.ts.
 *
 * The ministry lists its reports in an RSS feed; each entry embeds the PDF.
 * The first page of a report states the date the figures refer to ("Date de
 * rapportage : 27 novembre 2026") and the running totals in a sentence:
 * "Depuis le début de l'épidémie, la RDC a enregistré 12254 cas confirmés,
 * dont 6025 décès" (since 7 December 2026: "Depuis le début de l’épidémie,
 * 12 956 cas confirmés, dont 6 445 décès, ont été enregistrés"). The same
 * totals appear again in the "Total" row of the provinces table.
 *
 * Nothing here guesses. The figures are kept only when the sentence and the
 * table agree, the report's number and dates agree with each other and with
 * the feed, and the PDF comes from the ministry's own site. Anything else
 * throws, and the job asks a person.
 */
import { XMLParser } from 'fast-xml-parser';
import { extractText, getDocumentProxy } from 'unpdf';
import type { Reading } from './reading';

export const DRC_SOURCE_ID = 'drcSitrep';
export const DRC_FEED_URL = 'https://insp.cd/category/sitrep/feed/';
const SITE_HOST = 'insp.cd';

export interface DrcReport {
  /** The report's number, e.g. 197. */
  number: number;
  /** The report's page on the ministry's site (credited under the figures). */
  url: string;
  /** The PDF the figures are read from. */
  pdfUrl: string;
}

export interface DrcReading extends Reading {
  report: DrcReport;
}

const MONTHS: Record<string, number> = {
  janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6,
  juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12,
};
const MONTH_NAMES = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const pad = (value: number) => String(value).padStart(2, '0');

/** A real calendar date as YYYY-MM-DD, or undefined. */
function isoDate(year: number, month: number, day: number): string | undefined {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return undefined;
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** "27 novembre 2026" (or "1er décembre 2026") → "2026-11-27". */
export function parseFrenchDate(text: string): string | undefined {
  const match = /^(\d{1,2})(?:er)?\s+(\p{L}+)\s+(\d{4})$/u.exec(text.trim());
  if (!match) return undefined;
  const month = MONTHS[plain(match[2]!)];
  return month ? isoDate(Number(match[3]), month, Number(match[1])) : undefined;
}

/** "2026-11-27" → "27 novembre 2026", as the report writes dates. */
export function frenchDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  return `${day === 1 ? '1er' : day} ${MONTH_NAMES[month - 1]} ${year}`;
}

/** Finds the PDF embedded in a feed entry (the address is base64 inside the viewer's link). */
export function embeddedPdf(content: string): string | undefined {
  for (const [, data] of content.matchAll(/pdfemb-data=([A-Za-z0-9_-]+)/g)) {
    try {
      const url: unknown = JSON.parse(Buffer.from(data!, 'base64url').toString('utf8')).url;
      if (typeof url === 'string') return url;
    } catch {
      // Not the viewer's data; try the next one.
    }
  }
  return /(?:href|src)="(https:\/\/insp\.cd\/wp-content\/uploads\/[^"]+\.pdf)"/i.exec(content)?.[1];
}

/** Only a PDF on the ministry's own site is read. */
export function isMinistryPdf(address: string): boolean {
  try {
    const url = new URL(address);
    return url.protocol === 'https:' && url.host === SITE_HOST && url.pathname.startsWith('/wp-content/uploads/') && /\.pdf$/i.test(url.pathname);
  } catch {
    return false;
  }
}

const feedParser = new XMLParser({ ignoreAttributes: true, processEntities: true, trimValues: true, isArray: (name) => name === 'item' });

/** Finds the newest situation report listed in the ministry's feed. */
export function findLatestReport(xml: string): DrcReport {
  const items: unknown = feedParser.parse(xml)?.rss?.channel?.item;
  if (!Array.isArray(items)) throw new Error('The feed lists no reports.');

  let latest: DrcReport | undefined;
  for (const item of items as Record<string, unknown>[]) {
    const link = String(item.link ?? '').trim();
    const match = /^https:\/\/insp\.cd\/sitrep-n(\d+)-mve-bdbv-\d{2}-\d{2}-\d{4}\/?$/.exec(link);
    if (!match) continue;
    const number = Number(match[1]);
    if (latest && latest.number >= number) continue;
    const pdfUrl = embeddedPdf(String(item['content:encoded'] ?? ''));
    if (!pdfUrl) throw new Error(`The feed entry for situation report ${number} has no PDF (${link}).`);
    if (!isMinistryPdf(pdfUrl)) throw new Error(`The PDF of situation report ${number} is not on ${SITE_HOST}: ${pdfUrl}`);
    latest = { number, url: link.endsWith('/') ? link : `${link}/`, pdfUrl };
  }
  if (!latest) throw new Error('The feed lists no situation report.');
  return latest;
}

/** A number as the report writes it: "12254", "12 254" or "12.254". */
const NUMBER = String.raw`(\d{1,3}(?:[   .]\d{3})+|\d+)`;
const toNumber = (text: string) => Number(text.replace(/\D/g, ''));

/**
 * The numbers a table row can stand for. A thousands separator is a space,
 * so "Total 66 12 021 5 904" is read as 66, 12, 021, 5, 904, 12021, 5904...
 */
function rowNumbers(row: string): Set<number> {
  const tokens = row.split(/[\s  ]+/).filter((token) => /^\d+$/.test(token));
  const numbers = new Set<number>();
  for (let start = 0; start < tokens.length; start++) {
    let joined = tokens[start]!;
    numbers.add(Number(joined));
    for (let next = start + 1; next < tokens.length && tokens[next]!.length === 3; next++) {
      joined += tokens[next];
      numbers.add(Number(joined));
    }
  }
  return numbers;
}

/**
 * Reads the totals from the text of a report. `report` is the entry from the
 * feed; the report must carry the same number.
 */
export function parseDrcReport(text: string, report: DrcReport): DrcReading {
  const flat = text.replace(/[\s  ]+/g, ' ');

  const header = /SitRep\s*N\s*[°º]?\s*(\d+)\s*\/\s*MVE-BDBV\s*\/\s*(\d{2})\s*\/\s*(\d{2})\s*\/\s*(\d{4})/i.exec(flat);
  if (!header) throw new Error('The report has no "SitRep N°…/MVE-BDBV/…" heading; is this a situation report?');
  const number = Number(header[1]);
  if (number !== report.number) {
    throw new Error(`The feed lists report ${report.number}, but the PDF is report ${number}.`);
  }
  const headerDate = isoDate(Number(header[4]), Number(header[3]), Number(header[2]));

  const reported = /Date de rapportage\s*:\s*(\d{1,2}(?:er)? \p{L}+ \d{4})/iu.exec(flat);
  const asOf = reported ? parseFrenchDate(reported[1]!) : undefined;
  if (!asOf) throw new Error('The report does not say which date its figures refer to ("Date de rapportage").');
  if (headerDate !== asOf) {
    throw new Error(`The report's heading is dated ${headerDate ?? header.slice(2).join('/')}, but its figures are dated ${asOf}.`);
  }
  const issued = /Date de publication\s*:\s*(\d{1,2}(?:er)? \p{L}+ \d{4})/iu.exec(flat);
  const published = (issued && parseFrenchDate(issued[1]!)) || asOf;

  // The ministry has written the totals sentence in two ways:
  // "la RDC a enregistré 12254 cas confirmés, dont 6025 décès" (to 6 December 2026)
  // "Depuis le début de l'épidémie, 12 956 cas confirmés, dont 6 445 décès, ont été enregistrés" (from 7 December).
  const sentence = [
    new RegExp(`la RDC a enregistr[ée] ${NUMBER} cas confirm[ée]s,? dont ${NUMBER} d[ée]c[èe]s`, 'iu'),
    new RegExp(`Depuis le d[ée]but de l['’] ?[ée]pid[ée]mie,? ${NUMBER} cas confirm[ée]s,? dont ${NUMBER} d[ée]c[èe]s`, 'iu'),
  ].map((pattern) => pattern.exec(flat)).find((match) => match !== null);
  if (!sentence) {
    throw new Error(
      'The sentence with the totals ("la RDC a enregistré … cas confirmés, dont … décès" or "Depuis le début de l’épidémie, … cas confirmés, dont … décès") was not found. The wording has probably changed.',
    );
  }
  const cases = toNumber(sentence[1]!);
  const deaths = toNumber(sentence[2]!);

  // The same totals must stand in the "Total" row of the provinces table.
  const rows = text.split('\n').filter((line) => /^\s*Total\b/i.test(line));
  if (!rows.some((row) => rowNumbers(row).has(cases) && rowNumbers(row).has(deaths))) {
    throw new Error(`The report's sentence gives ${cases} cases and ${deaths} deaths, but no "Total" row of its tables shows both numbers.`);
  }

  return {
    sourceId: DRC_SOURCE_ID,
    what: 'the DR Congo Ministry of Health report',
    label: 'DR Congo Ministry of Health',
    url: report.url,
    asOf,
    countries: [{ iso: 'CD', name: 'RDC', confirmedCases: cases, confirmedDeaths: deaths, quote: `SitRep N°${number}: ${sentence[0]}` }],
    covers: ['CD'],
    notes: [],
    entry: {
      published,
      version: {
        lang: 'fr',
        title: `Rapport de situation de la maladie à virus Ebola, SitRep N°${number} (${frenchDate(asOf)})`,
        url: report.url,
      },
    },
    report,
  };
}

/** The text of a PDF, page after page, one line of text per line. */
export async function pdfText(bytes: Uint8Array): Promise<string> {
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== '%PDF-') throw new Error('The report is not a PDF file.');
  const pdf = await getDocumentProxy(bytes);
  const { text } = await extractText(pdf, { mergePages: false });
  return text.join('\n');
}
