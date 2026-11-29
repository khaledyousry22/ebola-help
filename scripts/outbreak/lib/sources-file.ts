/**
 * Keeps one source in src/data/sources.ts in step with the figures, so the
 * source shown under a figure is never dated earlier than the figure itself,
 * and, for a source whose address changes with each report (the DR Congo
 * Ministry of Health's daily report), links to the report the figures were
 * read from.
 *
 * Only the named source is touched. If the file does not read exactly as
 * expected, nothing is changed and the job reports it: a half-edited source
 * file is worse than an out-of-date one.
 */

export interface SourceDates {
  /** Date the publisher's page refers to (the CDC updates it with the figures). */
  published: string;
  /** Date we last opened the page. */
  checked: string;
}

export interface SourceVersion {
  lang: string;
  title: string;
  url: string;
}

/** Where the entry for `id` starts and ends in the file. */
function entryBounds(text: string, id: string): [number, number] {
  const start = text.indexOf(`\n  ${id}: {`);
  if (start === -1) throw new Error(`The source ${id} was not found in sources.ts`);
  const end = text.indexOf('\n  },', start);
  if (end === -1) throw new Error(`The entry for ${id} in sources.ts does not end as expected`);
  return [start, end];
}

function replaceOnce(block: string, field: string, pattern: RegExp, value: string, id: string): string {
  const matches = block.match(pattern) ?? [];
  if (matches.length !== 1) {
    throw new Error(`Expected one "${field}" for the source ${id} in sources.ts, found ${matches.length}`);
  }
  return block.replace(pattern, (_match, before: string, after: string) => `${before}${value}${after}`);
}

const datePattern = (field: string) => new RegExp(`(\\n\\s*${field}:\\s*')\\d{4}-\\d{2}-\\d{2}('\\s*,)`, 'g');
const textPattern = (field: string) => new RegExp(`(\\n\\s*${field}:\\s*')[^'\\\\\\n]*('\\s*,)`, 'g');

/** Returns the file's text with that source's dates replaced. */
export function updateSourceDates(text: string, id: string, dates: SourceDates): string {
  const [start, end] = entryBounds(text, id);
  let block = text.slice(start, end);
  for (const field of ['published', 'checked'] as const) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dates[field])) throw new Error(`Not a date: ${dates[field]}`);
    block = replaceOnce(block, field, datePattern(field), dates[field], id);
  }
  return text.slice(0, start) + block + text.slice(end);
}

/** Returns the file's text with the title and address of one language version of that source replaced. */
export function updateSourceVersion(text: string, id: string, version: SourceVersion): string {
  for (const value of [version.title, version.url]) {
    // The values are written between single quotes in a TypeScript file.
    if (!value || /['\\\n\r]/.test(value)) throw new Error(`Refusing to write ${JSON.stringify(value)} into sources.ts`);
  }
  const [start, end] = entryBounds(text, id);
  const entry = text.slice(start, end);
  const from = entry.indexOf(`\n      ${version.lang}: {`);
  if (from === -1) throw new Error(`The source ${id} has no "${version.lang}" version in sources.ts`);
  const to = entry.indexOf('\n      },', from);
  if (to === -1) throw new Error(`The "${version.lang}" version of ${id} in sources.ts does not end as expected`);

  let block = entry.slice(from, to);
  block = replaceOnce(block, 'title', textPattern('title'), version.title, id);
  block = replaceOnce(block, 'url', textPattern('url'), version.url, id);
  return text.slice(0, start) + entry.slice(0, from) + block + entry.slice(to) + text.slice(end);
}
