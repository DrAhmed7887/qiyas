// WHO expanded tables (public WHO data, unmodified values), indexed for exact lookup.
import type { Sex, TableId } from './types';
import type { LmsRow } from './lms';
import wfaBoys from '../../../data/who/wfa_boys.json';
import wfaGirls from '../../../data/who/wfa_girls.json';
import lhfaBoys from '../../../data/who/lhfa_boys.json';
import lhfaGirls from '../../../data/who/lhfa_girls.json';
import wflBoys from '../../../data/who/wfl_boys.json';
import wflGirls from '../../../data/who/wfl_girls.json';
import wfhBoys from '../../../data/who/wfh_boys.json';
import wfhGirls from '../../../data/who/wfh_girls.json';

export interface WhoFile {
  indicator: string;
  sex: string;
  key: string;
  source: string;
  columns: string[];
  rows: number[][];
}

const FILES: Readonly<Record<TableId, Readonly<Record<Sex, WhoFile>>>> = {
  wfa: { boys: wfaBoys, girls: wfaGirls },
  lhfa: { boys: lhfaBoys, girls: lhfaGirls },
  wfl: { boys: wflBoys, girls: wflGirls },
  wfh: { boys: wfhBoys, girls: wfhGirls },
};

/** Zip one array row with the file's column names into a typed row. */
export function toRow(columns: ReadonlyArray<string>, values: ReadonlyArray<number>): LmsRow {
  const row: Record<string, number> = {};
  for (let i = 0; i < columns.length; i++) {
    const col = columns[i];
    const val = values[i];
    if (col !== undefined && val !== undefined) row[col] = val;
  }
  return row as unknown as LmsRow;
}

/** Exact lookup, no interpolation. Undefined when the key is outside the table. */
export function lookupRow(table: TableId, sex: Sex, key: number): LmsRow | undefined {
  if (!Number.isInteger(key)) return undefined;
  const file = FILES[table][sex];
  const rows = file.rows;
  const first = rows[0];
  if (first === undefined || first[0] === undefined) return undefined;
  // WHO expanded tables are contiguous step-1 sorted by integer key; fall back to binary search if not.
  const direct = rows[key - first[0]];
  if (direct !== undefined && direct[0] === key) return toRow(file.columns, direct);
  let lo = 0;
  let hi = rows.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const candidate = rows[mid];
    const midKey = candidate?.[0];
    if (candidate === undefined || midKey === undefined) break;
    if (midKey === key) return toRow(file.columns, candidate);
    if (midKey < key) lo = mid + 1;
    else hi = mid - 1;
  }
  return undefined;
}

/** The raw WHO file, for tests and the "how this was calculated" view. */
export function whoFile(table: TableId, sex: Sex): WhoFile {
  return FILES[table][sex];
}
