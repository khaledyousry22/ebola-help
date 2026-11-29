/**
 * What a reader (lib/cdc.ts, lib/drc.ts) hands to the checks in lib/plan.ts:
 * the figures one official source gives, the date they refer to, and the
 * words they were read from.
 */

export interface CountryReading {
  iso: string;
  /** The country's name as the source writes it. */
  name: string;
  confirmedCases: number;
  confirmedDeaths: number;
  /** The words the numbers were read from, for a person to check. */
  quote: string;
}

export interface Reading {
  /** The id the figures are credited to (src/data/sources.ts). */
  sourceId: string;
  /** How the reports name the source, e.g. "the CDC page". */
  what: string;
  /** Short name for the commit message, e.g. "CDC". */
  label: string;
  /** Address shown in the report, for a person to check. */
  url: string;
  /** Date the figures refer to, as the source states it (YYYY-MM-DD). */
  asOf: string;
  countries: CountryReading[];
  /**
   * The countries this source reports on. A country it does not cover is
   * neither updated nor missed. Undefined means every country the site shows.
   */
  covers?: readonly string[];
  /** Anything odd that a person should look at. */
  notes: string[];
  /**
   * How the source entry in src/data/sources.ts should read once figures from
   * this reading are published: its date, and for a source whose address
   * changes with each report, the new title and address.
   */
  entry: {
    published: string;
    version?: { lang: string; title: string; url: string };
  };
}
