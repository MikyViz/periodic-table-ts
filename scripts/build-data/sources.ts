import type { DataSource } from '../../src/types.js';

/**
 * Per-dataset attribution, exported alongside the generated data so consumers
 * (and this library's own README) can audit provenance and license terms.
 *
 * IMPORTANT: `REFERENCE_COMPILATION` covers properties that are NOT yet
 * cross-checked against a primary source (electronegativity, ionization
 * energies beyond the first — see `FIRST_IONIZATION_ENERGY_SOURCE` for the
 * first, which was checked against NIST SRD 111 — electron affinity,
 * melting/boiling point, density, oxidation states, colors, discovery
 * metadata, appearance/summary text). The repo does not document a specific
 * source for these values. Verify them against primary literature (e.g. CRC
 * Handbook of Chemistry and Physics, NIST WebBook, original journal
 * articles) before relying on them for anything beyond general reference
 * use. The only exceptions are listed in the README "Data status" table.
 */
export const ATOMIC_MASS_SOURCE: DataSource = {
  name:
    'CIAAW Standard Atomic Weights 2024 table (IUPAC "Atomic Weights 2021" report, with ' +
    'gadolinium/lutetium/zirconium revised by CIAAW in 2024) / NIST SP 966',
  url: 'https://ciaaw.org/atomic-weights.htm',
  license: 'Terms not reviewed (CIAAW / IUPAC)',
  retrievedAt: '2026-11-17',
  notes:
    "See `AtomicMassKind` in src/types.ts for the 'standard' / 'conventional' / " +
    "'longest-lived-isotope' distinction. 'conventional' applies to exactly 14 elements " +
    '(H, Li, B, C, N, O, Mg, Si, S, Cl, Ar, Br, Tl, Pb) with IUPAC interval atomic weights ' +
    "(see each element's `atomicMass.interval`); 'longest-lived-isotope' applies to elements " +
    'with no IUPAC standard atomic weight at all, where the mass number of the longest-lived ' +
    'known isotope is used by convention. All values fetched directly from the live CIAAW ' +
    'table on 2026-11-17, not from memory. Gd (157.249(2)), Lu (174.966 69(5)), and Zr ' +
    '(91.222(3)) reflect the 2024 CIAAW revision and differ from older (pre-2024) reference ' +
    'tables — re-verified directly against the live CIAAW table on 2026-11-30; no change was ' +
    'needed.',
};

/**
 * Attribution for `ionizationEnergies[0]` (the first ionization energy)
 * only. Applied by `scripts/apply-nist-ie.ts`, which replaces any value
 * differing from NIST by >= 0.5 kJ/mol with `NIST_eV * EV_TO_KJ_MOL`,
 * rounded to 0.1 kJ/mol. Higher-order ionization energies
 * (`ionizationEnergies[1]`, `[2]`, ...) are NOT covered by this source —
 * they remain from the earlier reference-literature compilation (see
 * `REFERENCE_COMPILATION_SOURCE`) and have NOT yet been verified against
 * NIST or any other primary source.
 */
export const FIRST_IONIZATION_ENERGY_SOURCE: DataSource = {
  name: 'NIST SRD 111 — Ground Levels and Ionization Energies for the Neutral Atoms (2013 survey)',
  url: 'https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html',
  license: 'Terms under review (NIST data)',
  retrievedAt: '2026-11-17',
  notes:
    'Values converted from eV to kJ/mol using 1 eV = 96.48533212 kJ/mol. NIST flags some ' +
    'values as interpolated/estimated ("(...)") or theoretical ("[...]"); for those elements ' +
    "(Z=1, 59, 91, 100, 101, 104-108: H, Pr, Pa, Fm, Md, Rf, Db, Sg, Bh, Hs) 'ionizationEnergies' " +
    "is listed in that element's `estimated` array. Covers Z=1-108 only; NIST SRD 111 does not " +
    'publish values beyond Z=108.',
};

export const GROUND_STATE_CONFIG_SOURCE: DataSource = {
  name: 'NIST Atomic Spectra Database — Ground Levels and Ionization Energies',
  url: 'https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html',
  license: 'Terms under review (NIST data)',
  retrievedAt: '2026-11-17',
  notes:
    'Configurations for Z=104-118 are theoretical predictions (relativistic calculations), ' +
    'not direct measurements; flagged per-element where applicable.',
};

/**
 * Attribution for the radius fields. Only covalentRadius currently carries values;
 * physical definition/scale — they are not interchangeable and should not be
 * compared across field (e.g. an element's atomicRadius and covalentRadius
 * come from different underlying definitions, not just different sources).
 */
export const RADIUS_SCALE_SOURCE: DataSource = {
  name:
    'atomicRadius and vdwRadius: withheld (always null in this release, no source checked yet); ' +
    'covalentRadius: single-bond covalent radii (Cordero et al., Dalton Trans., 2832-2838, 2008)',
  license: 'Not reviewed: the terms of the cited radius compilation have not been checked yet',
  retrievedAt: '2026-11-17',
  notes:
    'atomicRadius and vdwRadius are always null in this release: they are withheld until checked ' +
    'against their primary sources. covalentRadius is in picometres (pm); `null` means no ' +
    'value is available for that element (the source paper covers elements up to Z = 96). ' +
    'covalentRadius status: 28 of 29 values that could be derived from the paper supporting ' +
    'information (bond-length sums and the Mogul comparison) match it within 1 pm; I differs by ' +
    '1 pm (139 here, 140 in the supporting table, within its stated uncertainty). The full table ' +
    'of the paper was not available, so the remaining values are not verified.',
};

/**
 * Attribution for the state/temperature/pressure convention used for the
 * `density` field.
 */
export const DENSITY_CONDITIONS_SOURCE: DataSource = {
  name: 'Density reference conditions',
  license: 'Factual/physical-constant data',
  retrievedAt: '2026-11-17',
  notes:
    'Solids and liquids: density at 298.15 K (25°C) and 1 atm. Gases: density at 273.15 K ' +
    '(0°C) and 1 atm (the conventional STP reference for gas density tables, distinct from ' +
    'the 298.15 K reference used for solids/liquids). `null` if unmeasured.',
};

export const REFERENCE_COMPILATION_SOURCE: DataSource = {
  name: 'Standard reference compilation (CRC Handbook of Chemistry and Physics; NIST WebBook)',
  license: 'Factual/physical-constant data; not copied from any CC BY-SA text',
  retrievedAt: '2026-11-17',
  notes:
    'TODO(maintainer): verify precision/uncertainty digits for radii, electronegativity, ' +
    'ionization energies beyond the first, electron affinity, melting/boiling point, density, ' +
    'and oxidation states against primary literature before relying on them for ' +
    'publication-grade accuracy. Exception: Ge and Sn electronAffinity were checked against ' +
    'Andersen, Haugen, Hotop, J. Phys. Chem. Ref. Data 28, 1511 (1999), Table 3 (see ' +
    'raw-elements.ts and scripts/null-disputed-values.ts); all other electronAffinity values ' +
    'remain unverified against a primary source, same as the rest of this TODO. A confidence ' +
    'pass (see chat history) already nulled out the ' +
    'lowest-confidence guesses (flat actinide electronegativity filler, several Bk/Cf/Es ' +
    'thermophysical values, unconfirmed Rf/Db/Sg/Cn ionization energies, and the 9 ' +
    'unconfirmed superheavy-element colors) rather than keep them as invented-looking numbers. ' +
    'meltingPoint/boilingPoint are both reported at 1 atm; `null` means the substance does not ' +
    'melt/boil at 1 atm at all (e.g. helium has no melting point at 1 atm down to 0 K) or ' +
    'sublimates/decomposes instead of following a normal solid->liquid->gas path at 1 atm — see ' +
    'the per-element comment in raw-elements.ts for the specific reason and the removed old ' +
    'value, where applicable.',
};

/**
 * Documents the role of the local-only PubChem comparison script
 * (`scripts/compare-pubchem.ts`), which reads `data/raw/pubchem_periodic_table.json`
 * purely as a discrepancy detector during development.
 */
export const PUBCHEM_COMPARISON_NOTE: DataSource = {
  name: 'PubChem PeriodicTable.json (dev-only discrepancy detector, not a data source)',
  url: 'https://pubchem.ncbi.nlm.nih.gov/periodic-table/',
  license: 'Not redistributed; used locally only, never published',
  retrievedAt: '2026-11-17',
  notes:
    '`scripts/compare-pubchem.ts` reads this file locally to flag numeric disagreements between ' +
    "this library's bundled values and PubChem's periodic table for manual review. It is a " +
    'development-only cross-check: no PubChem value has been copied into raw-elements.ts, the ' +
    'file is not part of the published package (see `data/raw/` in `.gitignore`-equivalent ' +
    'build exclusions), and a DIFF reported by the script is not by itself sufficient grounds ' +
    'to change a value — see data/VERIFICATION_TODO.md for the outstanding worklist and the ' +
    'third-source-required rule for everything except ionization energy, electron ' +
    'configuration, and atomic mass.',
};
