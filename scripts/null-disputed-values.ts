/**
 * Nulls `{meltingPoint, boilingPoint, density, electronegativityPauling,
 * electronAffinity}` values that disagree with PubChem's periodic table by
 * more than 5% (relative), reusing the same PubChem column mapping and
 * eV->kJ/mol conversion as scripts/compare-pubchem.ts. Ionization energies
 * (judged against NIST, see scripts/apply-nist-ie.ts) and vdwRadius
 * (mixed-scale, see sources.ts TODO) are intentionally out of scope.
 *
 * For each flagged (element, field):
 *   - the field's line in raw-elements.ts is replaced with a comment
 *     recording the removed value and the reason;
 *   - if that field name was listed in the element's `estimated` array, it
 *     is removed from there too (an `estimated` entry only makes sense for
 *     a *present* value — see src/types.ts).
 *
 * No PubChem value is ever written into raw-elements.ts or
 * data/VERIFICATION_TODO.md — only our own (now-removed) value.
 *
 * `RESOLVED_BY_THIRD_SOURCE` below is a small, explicit allow-list of
 * (atomicNumber, field) pairs that are skipped entirely by the diff/null
 * logic because a maintainer has already checked them against an
 * independent primary source and confirmed our value over PubChem's.
 *
 * Run via `npx tsx scripts/null-disputed-values.ts`, then `npm run build:data`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { RAW_ELEMENTS } from './build-data/raw-elements.js';

const EV_TO_KJ_MOL = 96.48533212;
const REL_DIFF_THRESHOLD = 0.05;

/**
 * (atomicNumber, field) pairs that are "resolved by third source": a
 * maintainer has checked our value against an independent primary source
 * (not PubChem) and confirmed it, even though it still disagrees with
 * PubChem's periodic table by more than REL_DIFF_THRESHOLD. These are
 * skipped entirely by the diff/null logic below — PubChem being "wrong" per
 * the third source is not grounds to null a value this script has already
 * been told is correct.
 *
 * - Ge (Z=32) / electronAffinity, Sn (Z=50) / electronAffinity: PubChem's EA
 *   is wrong, not ours. Andersen, Haugen, Hotop, "Binding Energies in Atomic
 *   Negative Ions: III", J. Phys. Chem. Ref. Data 28, 1511 (1999), Table 3:
 *     Ge: 1.232 712(15) eV -> 118.9 kJ/mol
 *     Sn: 1.112 066(15) eV -> 107.3 kJ/mol
 *   (both x EV_TO_KJ_MOL, rounded to 0.1 kJ/mol) — see raw-elements.ts.
 */
const RESOLVED_BY_THIRD_SOURCE = new Set<string>(['32:electronAffinity', '50:electronAffinity']);
const resolvedKey = (z: number, field: string): string => `${String(z)}:${field}`;

const __dirname = dirname(fileURLToPath(import.meta.url));
const RAW_ELEMENTS_PATH = resolve(__dirname, 'build-data/raw-elements.ts');
const PUBCHEM_PATH = resolve(__dirname, '../data/raw/pubchem_periodic_table.json');
const VERIFICATION_TODO_PATH = resolve(__dirname, '../data/VERIFICATION_TODO.md');

interface PubChemTable {
  Table: { Columns: { Column: string[] }; Row: { Cell: string[] }[] };
}

const pubchem = JSON.parse(readFileSync(PUBCHEM_PATH, 'utf8')) as PubChemTable;
const columns = pubchem.Table.Columns.Column;
const col = (name: string): number => {
  const i = columns.indexOf(name);
  if (i < 0) throw new Error(`Column "${name}" not found in the PubChem file`);
  return i;
};

const IDX = {
  z: col('AtomicNumber'),
  electronegativity: col('Electronegativity'),
  electronAffinity: col('ElectronAffinity'), // eV
  meltingPoint: col('MeltingPoint'), // K
  boilingPoint: col('BoilingPoint'), // K
  density: col('Density'), // g/cm3
};

const num = (cell: string | undefined): number | null => {
  if (cell === undefined || cell.trim() === '') return null;
  const n = Number.parseFloat(cell);
  return Number.isFinite(n) ? n : null;
};

const byZ = new Map<number, string[]>();
for (const { Cell } of pubchem.Table.Row) {
  const z = Number(Cell[IDX.z]);
  if (Number.isInteger(z)) byZ.set(z, Cell);
}

const evToKj = (v: number | null): number | null => (v === null ? null : v * EV_TO_KJ_MOL);

type RawElement = (typeof RAW_ELEMENTS)[number];

interface FieldRule {
  field:
    'meltingPoint' | 'boilingPoint' | 'density' | 'electronegativityPauling' | 'electronAffinity';
  ours: (e: RawElement) => number | null | undefined;
  theirs: (cells: string[]) => number | null;
}

const RULES: FieldRule[] = [
  { field: 'meltingPoint', ours: (e) => e.meltingPoint, theirs: (c) => num(c[IDX.meltingPoint]) },
  { field: 'boilingPoint', ours: (e) => e.boilingPoint, theirs: (c) => num(c[IDX.boilingPoint]) },
  { field: 'density', ours: (e) => e.density, theirs: (c) => num(c[IDX.density]) },
  {
    field: 'electronegativityPauling',
    ours: (e) => e.electronegativityPauling,
    theirs: (c) => num(c[IDX.electronegativity]),
  },
  {
    field: 'electronAffinity',
    ours: (e) => e.electronAffinity,
    theirs: (c) => evToKj(num(c[IDX.electronAffinity])),
  },
];

interface DiffRow {
  z: number;
  symbol: string;
  field: FieldRule['field'];
  ours: number;
  relDiff: number;
}

const allDiffs: DiffRow[] = [];
for (const e of RAW_ELEMENTS) {
  const cells = byZ.get(e.atomicNumber);
  if (!cells) continue;
  for (const rule of RULES) {
    if (RESOLVED_BY_THIRD_SOURCE.has(resolvedKey(e.atomicNumber, rule.field))) continue;
    const ours = rule.ours(e);
    const theirs = rule.theirs(cells);
    if (ours === null || ours === undefined || theirs === null) continue;
    const relDiff = Math.abs(ours - theirs) / Math.abs(theirs);
    allDiffs.push({ z: e.atomicNumber, symbol: e.symbol, field: rule.field, ours, relDiff });
  }
}

const toNull = allDiffs.filter((d) => d.relDiff > REL_DIFF_THRESHOLD).sort((a, b) => a.z - b.z);
const remainingDiffs = allDiffs
  .filter((d) => d.relDiff <= REL_DIFF_THRESHOLD && d.relDiff > 0)
  .sort((a, b) => a.z - b.z);

// --- Edit raw-elements.ts ---------------------------------------------

const BLOCK_RE = / {2}\{\n {4}atomicNumber: (\d+),\n[\s\S]*?\n {2}\},\n/g;
const source = readFileSync(RAW_ELEMENTS_PATH, 'utf8');
const nulledLog: string[] = [];

const updated = source.replace(BLOCK_RE, (block, zText: string) => {
  const z = Number(zText);
  const fieldsHere = toNull.filter((d) => d.z === z);
  if (fieldsHere.length === 0) return block;

  let next = block;
  for (const d of fieldsHere) {
    const fieldRe = new RegExp(`( {4})${d.field}: ([^,\\n]+),\\n`);
    const m = fieldRe.exec(next);
    if (!m) {
      throw new Error(`Could not find "${d.field}:" line for Z=${String(z)} (${d.symbol})`);
    }
    const whole = m[0];
    const indent = m[1] ?? '    ';
    const valueText = m[2] ?? '';
    next = next.replace(
      whole,
      `${indent}// was ${valueText}; sources disagree by >5% (see data/VERIFICATION_TODO.md)\n`,
    );

    // Drop the field from `estimated` (if listed) — it no longer has a
    // present value to flag as an estimate.
    const estimatedRe = /estimated: \[([^\]]*)\],\n/;
    const em = estimatedRe.exec(next);
    const estimatedList = em?.[1] ?? '';
    if (em && estimatedList.includes(`'${d.field}'`)) {
      const fields = estimatedList
        .split(',')
        .map((s) => s.trim().replace(/^'|'$/g, ''))
        .filter((s) => s.length > 0 && s !== d.field);
      next =
        fields.length > 0
          ? next.replace(em[0], `estimated: [${fields.map((f) => `'${f}'`).join(', ')}],\n`)
          : next.replace(em[0], '');
    }

    nulledLog.push(`${String(z)} ${d.symbol} ${d.field} ${valueText} -> null`);
  }
  return next;
});

writeFileSync(RAW_ELEMENTS_PATH, updated, 'utf8');
console.log(nulledLog.join('\n'));
console.log(`\n${String(nulledLog.length)} value(s) nulled.`);

// --- Regenerate data/VERIFICATION_TODO.md -------------------------------

let doc = `# Verification worklist (PubChem discrepancy check)

Judge for each field: ionization energy and electron configuration = NIST SRD 111;
atomic mass = CIAAW; all others need a third independent source (CRC Handbook or
similar) before any change.

Generated by \`npx tsx scripts/null-disputed-values.ts\` (which reuses the
PubChem column mapping and eV->kJ/mol conversion from
\`scripts/compare-pubchem.ts\`). Scope: meltingPoint, boilingPoint, density,
electronegativityPauling, electronAffinity — ionization energy (NIST-judged)
and vdwRadius (mixed-scale) are out of scope for this check. Only our own value
is listed below for each row — no PubChem number, and (unlike earlier revisions
of this file) no relative-difference figure either, since a relative difference
combined with our value lets a reader back-compute PubChem's number. The
relative-difference column was removed from this file and now lives only in the
gitignored \`data/local/VERIFICATION_TODO-with-diffs.md\` (not committed, not
published). This file contains no PubChem numbers and no per-row differences.
Rows in the "Nulled" table are known to differ from PubChem by more than 5%,
which bounds PubChem's value only loosely. Earlier revisions of this file in
git history did contain the relative-difference column.

Ge (Z=32) and Sn (Z=50) \`electronAffinity\` disagree with PubChem by more than
5% but are resolved, not pending: checked against Andersen, Haugen, Hotop,
J. Phys. Chem. Ref. Data 28, 1511 (1999), Table 3 (see the
\`RESOLVED_BY_THIRD_SOURCE\` allow-list in this script and the citation comment
in raw-elements.ts), so they are intentionally excluded from both tables
below rather than nulled again.

## Nulled (restore only after a third independent source confirms)

Our value disagreed with PubChem by more than 5% (relative); the value was
removed from raw-elements.ts (see the "was <value>" comment left in place).

| Z | Symbol | Field | Old value |
| --- | --- | --- | --- |
`;
for (const d of toNull) {
  doc += `| ${String(d.z)} | ${d.symbol} | ${d.field} | ${String(d.ours)} |\n`;
}

doc += `
## Remaining DIFF rows under 5%

Both sources have a value and disagree, but by 5% (relative) or less — left
in place, not nulled, still worth a third-source check before being treated
as settled.

| Z | Symbol | Field | Our value |
| --- | --- | --- | --- |
`;
for (const d of remainingDiffs) {
  doc += `| ${String(d.z)} | ${d.symbol} | ${d.field} | ${String(d.ours)} |\n`;
}

writeFileSync(VERIFICATION_TODO_PATH, doc, 'utf8');
console.log(`Wrote ${VERIFICATION_TODO_PATH}`);
