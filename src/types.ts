/**
 * Core data model for `@mikyviz/periodic-table`.
 *
 * Unit conventions (documented once here; individual fields reference this
 * section rather than repeating it):
 * - Temperatures are in kelvin (K).
 * - Energies (ionization energy, electron affinity) are in kilojoules per
 *   mole (kJ/mol).
 * - Radii (atomic, covalent, van der Waals) are in picometres (pm). See each
 *   field's JSDoc below for the specific scale/source, since "atomic radius"
 *   in particular is not a single well-defined physical quantity.
 * - Density is in grams per cubic centimetre (g/cm³). Solids and liquids are
 *   at 298.15 K (25°C) and 1 atm; gases are at 273.15 K (0°C) and 1 atm
 *   (the conventional STP reference used for gas density tables), unless a
 *   dataset note says otherwise.
 * - Atomic mass is in unified atomic mass units (u), equivalently g/mol.
 * - Isotope mass is in unified atomic mass units (u).
 * - Half-life is in seconds.
 *
 * Nullability convention: fields modeling a *measured physical property*
 * (electronegativity, radii, electron affinity, melting/boiling point,
 * density, the CPK/Jmol colors) are always present but typed `T | null`:
 * `null` means the property was considered but no reliable value exists for
 * this element (e.g. He has no melting point at 1 atm; several superheavy
 * elements have never been characterized). Fields that are optional (`?`)
 * instead model something that may not *apply* at all (e.g. `group` for
 * f-block elements, `latinName` for elements with no distinct classical
 * Latin name, `discoveredYear` for elements known since antiquity).
 */

/** Orbital block an element belongs to. */
export type Block = 's' | 'p' | 'd' | 'f';

/**
 * Chemical category used for coloring/grouping in periodic table UIs.
 * `'unknown'` is used for superheavy elements whose chemistry has not been
 * experimentally confirmed.
 */
export type ElementCategory =
  | 'alkali-metal'
  | 'alkaline-earth-metal'
  | 'lanthanide'
  | 'actinide'
  | 'transition-metal'
  | 'post-transition-metal'
  | 'metalloid'
  | 'reactive-nonmetal'
  | 'noble-gas'
  | 'unknown';

/** Physical state at standard conditions (298.15 K, 1 atm). */
export type StandardState = 'solid' | 'liquid' | 'gas' | 'unknown';

/**
 * A decay mode for a radioactive isotope. The union covers the common,
 * well-known modes for autocomplete, while the `string & {}` branch allows
 * other IAEA/NUBASE decay-mode strings without widening to plain `string`
 * (and without losing autocomplete for the common cases).
 */
export type DecayMode =
  | 'alpha'
  | 'beta-minus'
  | 'beta-plus'
  | 'electron-capture'
  | 'isomeric-transition'
  | 'spontaneous-fission'
  | 'proton-emission'
  | 'neutron-emission'
  | (string & {});

/**
 * Localized element names (`en`, `ru`, `he` are built into the core
 * package). The classical Latin name, where it differs from the English
 * name (e.g. `Na` from *natrium*), is modeled separately on
 * {@link Element.latinName} rather than here, since it is only defined for
 * ~11 elements with historical Latin symbol etymology, not all 118.
 * Additional locale codes may be added via the index signature without a
 * breaking change.
 */
export interface LocalizedNames {
  en: string;
  ru: string;
  he: string;
  [locale: string]: string;
}

/**
 * How an element's standard atomic mass was determined, per IUPAC/CIAAW
 * convention:
 * - `'standard'`: a single IUPAC standard atomic weight with a reported
 *   uncertainty, from a consistent terrestrial isotopic composition. This
 *   also covers Th, Pa, and U, which have IUPAC standard atomic weights
 *   despite being radioactive (their natural isotopic composition is
 *   consistent enough to support one).
 * - `'conventional'`: the element's natural isotopic composition varies
 *   measurably by source material, so IUPAC publishes an interval instead
 *   of a single value (see {@link AtomicMass.interval}); `value` here is
 *   IUPAC's conventional abridged value for general use (no `uncertainty`,
 *   since it is not a measurement uncertainty). Exactly 14 elements
 *   currently have this status: H, Li, B, C, N, O, Mg, Si, S, Cl, Ar, Br,
 *   Tl, Pb.
 * - `'longest-lived-isotope'`: the element has no IUPAC standard atomic
 *   weight at all (no stable isotope and no consistent natural abundance);
 *   `value` is the mass number of the isotope with the longest half-life in
 *   NUBASE2020 (measured half-lives are preferred over estimated ones). This
 *   is the rule of this library and may differ from the bracketed mass
 *   numbers in other periodic tables. For some superheavy elements the
 *   underlying half-lives have uncertainties above 50%.
 */
export type AtomicMassKind = 'standard' | 'conventional' | 'longest-lived-isotope';

/**
 * Atomic mass (a.k.a. standard atomic weight), in u (equivalently g/mol).
 * `uncertainty` is the reported standard uncertainty in the last digit(s),
 * in the same unit, when published by the source (e.g. CIAAW); it is only
 * ever present when `kind` is `'standard'`.
 */
export interface AtomicMass {
  value: number;
  uncertainty?: number;
  kind: AtomicMassKind;
  /**
   * The CIAAW interval `[lower, upper]`, in u, for elements where `kind` is
   * `'conventional'` — the actual source of truth for those 14 elements;
   * `value` is merely the conventional abridged point value derived from
   * it. `undefined` for `'standard'` and `'longest-lived-isotope'` kinds.
   */
  interval?: readonly [number, number];
}

/**
 * A single ionization energy measurement.
 * `order` is 1 for the first ionization energy, 2 for the second, etc. A
 * shorter array (or an empty one) simply means higher orders are not known
 * with enough confidence to include — there is no `null` entry for "unknown
 * order N", since the array length already encodes that.
 * `value` is in kJ/mol.
 */
export interface IonizationEnergy {
  order: number;
  value: number;
}

/** A known oxidation state for an element. */
export interface OxidationState {
  value: number;
  /** Whether this is one of the element's most commonly observed states. */
  common: boolean;
}

/**
 * Attribution for a dataset, attached per data module (e.g. one per bundled
 * data source) rather than per field, so licensing and provenance can be
 * audited at the dataset level.
 */
export interface DataSource {
  /** Human-readable name of the source, e.g. "NIST SP 966" or "CIAAW 2021". */
  name: string;
  /** Canonical URL for the source, when available. */
  url?: string;
  /** License or usage terms under which the data is redistributed. */
  license: string;
  /** ISO 8601 date the data was retrieved/verified from the source. */
  retrievedAt?: string;
  /** Free-text notes, e.g. caveats about interpolated or estimated values. */
  notes?: string;
}

/**
 * A chemical element and its physical, chemical, and descriptive properties.
 * See the module-level documentation for unit conventions and the
 * `T | null` vs `T | undefined` nullability convention.
 */
export interface Element {
  /** Proton count (Z); also the element's unique identifier within this library. */
  atomicNumber: number;
  /** IUPAC element symbol, e.g. "Fe". Case-sensitive canonical form. */
  symbol: string;
  names: LocalizedNames;
  /**
   * Classical Latin name, only present for the handful of elements whose
   * symbol derives from a distinct historical Latin name (e.g. `Na` from
   * *natrium*, `Fe` from *ferrum*). `undefined` for the other ~107
   * elements, including modern elements whose English name is already a
   * Neo-Latin scientific coinage.
   */
  latinName?: string;
  atomicMass: AtomicMass;
  /** Periodic table group (column), 1-18. `undefined` for f-block elements. */
  group?: number;
  /** Periodic table period (row), 1-7 (extensible to 8 for future elements). */
  period: number;
  block: Block;
  category: ElementCategory;
  /** Ground-state electron configuration, e.g. "[Ar] 3d6 4s2". */
  electronConfiguration: string;
  /** Electrons per shell, innermost (K) first, e.g. [2, 8, 8, 2] for Ca. */
  shells: readonly number[];
  /** Pauling electronegativity (dimensionless); `null` if not assigned/known. */
  electronegativityPauling: number | null;
  /**
   * Reserved: always `null` in this release. Empirical atomic radii (Slater,
   * 1964) are withheld until the values have been checked against the
   * primary table. Do not rely on this field.
   */
  atomicRadius: number | null;
  /**
   * Single-bond covalent radius, in pm, per Cordero et al. (2008),
   * "Covalent radii revisited", Dalton Trans., 2832-2838. `null` if unknown.
   */
  covalentRadius: number | null;
  /**
   * Reserved: always `null` in this release. Van der Waals radii are withheld
   * until a single published scale is chosen and checked against its primary
   * table. Do not rely on this field.
   */
  vdwRadius: number | null;
  /** Successive ionization energies, in kJ/mol, ordered by `order`. */
  ionizationEnergies: readonly IonizationEnergy[];
  /**
   * Electron affinity, in kJ/mol. Positive values denote energy released.
   * `null` if not applicable (e.g. no stable anion forms) or not known.
   */
  electronAffinity: number | null;
  oxidationStates: readonly OxidationState[];
  standardState: StandardState;
  /** Melting point, in K; `null` if unmeasured or not applicable at 1 atm. */
  meltingPoint: number | null;
  /** Boiling point, in K; `null` if unmeasured or not applicable at 1 atm. */
  boilingPoint: number | null;
  /** Density, in g/cm³ (see module docs for the temperature/pressure convention); `null` if unmeasured. */
  density: number | null;
  /** Year of discovery or first isolation. `undefined` if known since antiquity. */
  discoveredYear?: number;
  discoveredBy?: string;
  /** CPK color scheme hex color, e.g. "#ffffff"; `null` if no confirmed value exists. */
  cpkColor: string | null;
  /** Jmol color scheme hex color, e.g. "#ffffff"; `null` if no confirmed value exists. */
  jmolColor: string | null;
  /** Short free-text description of physical appearance, e.g. "silvery-white". */
  appearance?: string;
  /** Short free-text summary for display in UIs. */
  summary?: string;
  /**
   * Names of fields on this element whose present (non-null) value is not
   * directly measured: theoretical, extrapolated, or estimated — e.g. a
   * melting point approximated from a microgram-scale sample, or an
   * electron configuration computed from relativistic theory for an
   * element too heavy to have been spectroscopically observed.
   * `undefined` (not an empty array) when every populated field on this
   * element is a direct measurement.
   *
   * For `ionizationEnergies`, this flag is set for every element whose NIST
   * value is marked with square brackets (determined by interpolation,
   * extrapolation or another semi-empirical procedure) or with parentheses
   * (from an ab-initio calculation, or otherwise not derived from evaluated
   * experimental data), per the legend in NIST's Atomic Spectra Database help
   * for ionization energies. The flag does not distinguish between the two.
   */
  estimated?: (keyof Element)[];
}

/**
 * A nuclide (specific isotope) of an element.
 */
export interface Isotope {
  /** Proton count (Z), matches the parent {@link Element.atomicNumber}. */
  atomicNumber: number;
  /** Mass number (A), i.e. protons + neutrons. */
  massNumber: number;
  /** IUPAC element symbol, matches the parent {@link Element.symbol}. */
  symbol: string;
  /** Isotopic mass, in u. */
  mass: {
    value: number;
    /** Standard uncertainty in the same unit, or `null` if not reported by the source. */
    uncertainty: number | null;
  };
  /**
   * Natural abundance as a mole fraction in [0, 1], or `null` for isotopes
   * with no measured natural occurrence (all synthetic-only isotopes).
   */
  abundance: {
    value: number;
    uncertainty: number | null;
  } | null;
  /** Half-life, in seconds; `null` for stable isotopes. */
  halfLifeSeconds: number | null;
  stable: boolean;
  /**
   * Known decay modes (e.g. `'alpha'`, `'beta-minus'`), empty for stable
   * isotopes. Typed as {@link DecayMode} (which also accepts arbitrary
   * strings) rather than plain `string[]` so common modes still get
   * autocomplete.
   */
  decayModes: readonly DecayMode[];
}
