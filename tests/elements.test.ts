import { describe, expect, it } from 'vitest';
import { findElements, getElement, getElements, type Element } from '../src/index.js';

describe('getElements', () => {
  it('returns exactly 118 elements', () => {
    expect(getElements()).toHaveLength(118);
  });

  it('returns elements ordered by atomic number with no gaps', () => {
    const elements = getElements();
    elements.forEach((el, i) => {
      expect(el.atomicNumber).toBe(i + 1);
    });
  });

  it('has no duplicate symbols', () => {
    const symbols = getElements().map((el) => el.symbol);
    expect(new Set(symbols).size).toBe(symbols.length);
  });

  it('returns a frozen/shared reference, not a defensive copy', () => {
    expect(getElements()).toBe(getElements());
  });
});

describe('getElement', () => {
  it('looks up by atomic number', () => {
    expect(getElement(26)?.symbol).toBe('Fe');
  });

  it('looks up by symbol, case-insensitively', () => {
    expect(getElement('Fe')?.atomicNumber).toBe(26);
    expect(getElement('fe')?.atomicNumber).toBe(26);
    expect(getElement('FE')?.atomicNumber).toBe(26);
  });

  it('looks up by English name, case-insensitively', () => {
    expect(getElement('Iron')?.symbol).toBe('Fe');
    expect(getElement('iron')?.symbol).toBe('Fe');
  });

  it('looks up by Russian name', () => {
    expect(getElement('Железо')?.symbol).toBe('Fe');
  });

  it('looks up by Hebrew name', () => {
    expect(getElement('ברזל')?.symbol).toBe('Fe');
  });

  it('looks up by Latin name for elements with classical etymology', () => {
    expect(getElement('Natrium')?.symbol).toBe('Na');
    expect(getElement('ferrum')?.symbol).toBe('Fe');
  });

  it('returns undefined for an unknown atomic number', () => {
    expect(getElement(200)).toBeUndefined();
    expect(getElement(0)).toBeUndefined();
  });

  it('returns undefined for an unknown symbol or name', () => {
    expect(getElement('Xx')).toBeUndefined();
    expect(getElement('Unobtainium')).toBeUndefined();
  });

  it('tolerates surrounding whitespace in string queries', () => {
    expect(getElement('  Fe  ')?.atomicNumber).toBe(26);
  });
});

describe('findElements', () => {
  it('filters by block', () => {
    const noble = findElements({ block: 'p', category: 'noble-gas' });
    expect(noble.map((el) => el.symbol).sort()).toEqual(['Ar', 'Kr', 'Ne', 'Rn', 'Xe'].sort());
  });

  it('filters by group', () => {
    const alkali = findElements({ group: 1 });
    expect(alkali.map((el) => el.symbol)).toEqual(['H', 'Li', 'Na', 'K', 'Rb', 'Cs', 'Fr']);
  });

  it('filters by period', () => {
    expect(findElements({ period: 1 })).toHaveLength(2);
  });

  it('filters by category', () => {
    const lanthanides = findElements({ category: 'lanthanide' });
    expect(lanthanides).toHaveLength(15);
  });

  it('filters by standard state', () => {
    const liquids = findElements({ state: 'liquid' });
    expect(liquids.map((el) => el.symbol).sort()).toEqual(['Br', 'Hg']);
  });

  it('filters by mass range', () => {
    const light = findElements({ mass: { max: 10 } });
    expect(light.map((el) => el.symbol)).toEqual(['H', 'He', 'Li', 'Be']);
  });

  it('combines multiple criteria with AND semantics', () => {
    const result = findElements({ group: 17, state: 'gas' });
    expect(result.map((el) => el.symbol).sort()).toEqual(['Cl', 'F']);
  });

  it('returns an empty array when nothing matches', () => {
    expect(findElements({ period: 1, category: 'lanthanide' })).toEqual([]);
  });
});

describe('element data integrity', () => {
  const elements = getElements();

  it('every element has required non-optional fields populated', () => {
    for (const el of elements) {
      expect(el.symbol).toBeTruthy();
      expect(el.names.en).toBeTruthy();
      expect(el.names.ru).toBeTruthy();
      expect(el.names.he).toBeTruthy();
      expect(el.atomicMass.value).toBeGreaterThan(0);
      expect(el.period).toBeGreaterThanOrEqual(1);
      expect(el.period).toBeLessThanOrEqual(7);
      expect(['s', 'p', 'd', 'f']).toContain(el.block);
      expect(el.electronConfiguration.length).toBeGreaterThan(0);
      expect(Array.isArray(el.shells)).toBe(true);
      expect(el.shells.length).toBeGreaterThan(0);
      if (el.cpkColor !== null) expect(el.cpkColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
      if (el.jmolColor !== null) expect(el.jmolColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it('shell electron counts sum to the atomic number for every element', () => {
    for (const el of elements) {
      const total = el.shells.reduce((a: number, b: number) => a + b, 0);
      expect(total).toBe(el.atomicNumber);
    }
  });

  it('ionization energies are listed in increasing order starting at 1', () => {
    for (const el of elements) {
      el.ionizationEnergies.forEach((ionEnergy, i) => {
        expect(ionEnergy.order).toBe(i + 1);
      });
    }
  });

  it('physical properties fall within physically sane ranges when known', () => {
    const checkRange = (value: number | null, min: number, max: number) => {
      if (value !== null) {
        expect(value).toBeGreaterThanOrEqual(min);
        expect(value).toBeLessThanOrEqual(max);
      }
    };
    for (const el of elements) {
      checkRange(el.electronegativityPauling, 0, 4.5);
      checkRange(el.meltingPoint, 0, 4200);
      checkRange(el.boilingPoint, 0, 6200);
      checkRange(el.density, 0, 23);
    }
  });

  it('nullable physical-property fields are never absent (always number or null)', () => {
    for (const el of elements) {
      for (const field of [
        'electronegativityPauling',
        'atomicRadius',
        'covalentRadius',
        'vdwRadius',
        'electronAffinity',
        'meltingPoint',
        'boilingPoint',
        'density',
        'cpkColor',
        'jmolColor',
      ] as const) {
        expect(Object.prototype.hasOwnProperty.call(el, field)).toBe(true);
      }
    }
  });

  it('has no reliable color for the 9 least-characterized superheavy elements', () => {
    const byClass = new Map<string, Element>(elements.map((el) => [el.symbol, el]));
    for (const symbol of ['Ds', 'Rg', 'Cn', 'Nh', 'Fl', 'Mc', 'Lv', 'Ts', 'Og']) {
      expect(byClass.get(symbol)?.cpkColor).toBeNull();
      expect(byClass.get(symbol)?.jmolColor).toBeNull();
    }
  });

  it('only sets latinName for elements with classical Latin symbol etymology', () => {
    const byClass = new Map<string, Element>(elements.map((el) => [el.symbol, el]));
    const classical = { Na: 'Natrium', K: 'Kalium', Fe: 'Ferrum', Cu: 'Cuprum', Ag: 'Argentum' };
    for (const [symbol, latin] of Object.entries(classical)) {
      expect(byClass.get(symbol)?.latinName).toBe(latin);
    }
    expect(byClass.get('O')?.latinName).toBeUndefined();
    expect(byClass.get('He')?.latinName).toBeUndefined();
  });

  it('reports the correct atomicMass.kind and value for a representative sample', () => {
    const byClass = new Map<string, Element>(elements.map((el) => [el.symbol, el]));
    expect(byClass.get('H')?.atomicMass).toMatchObject({ value: 1.008, kind: 'conventional' });
    expect(byClass.get('C')?.atomicMass).toMatchObject({ value: 12.011, kind: 'conventional' });
    expect(byClass.get('Cl')?.atomicMass).toMatchObject({ value: 35.45, kind: 'conventional' });
    expect(byClass.get('Tc')?.atomicMass).toMatchObject({
      value: 97,
      kind: 'longest-lived-isotope',
    });
    expect(byClass.get('Pm')?.atomicMass).toMatchObject({
      value: 145,
      kind: 'longest-lived-isotope',
    });
    expect(byClass.get('Po')?.atomicMass).toMatchObject({
      value: 209,
      kind: 'longest-lived-isotope',
    });
    expect(byClass.get('Fr')?.atomicMass).toMatchObject({
      value: 223,
      kind: 'longest-lived-isotope',
    });
    expect(byClass.get('Ra')?.atomicMass).toMatchObject({
      value: 226,
      kind: 'longest-lived-isotope',
    });
    expect(byClass.get('Og')?.atomicMass).toMatchObject({
      value: 295,
      kind: 'longest-lived-isotope',
    });
    // U is radioactive but has a published IUPAC standard atomic weight
    // (consistent terrestrial isotopic composition), unlike Tc/Pm/Po/Fr/Ra/Og.
    expect(byClass.get('U')?.atomicMass).toMatchObject({ value: 238.02891, kind: 'standard' });
  });

  it('has kind=conventional with a correct CIAAW interval for all 14 interval elements', () => {
    const byClass = new Map<string, Element>(elements.map((el) => [el.symbol, el]));
    const expected: Record<string, { value: number; interval: [number, number] }> = {
      H: { value: 1.008, interval: [1.00784, 1.00811] },
      Li: { value: 6.94, interval: [6.938, 6.997] },
      B: { value: 10.81, interval: [10.806, 10.821] },
      C: { value: 12.011, interval: [12.0096, 12.0116] },
      N: { value: 14.007, interval: [14.00643, 14.00728] },
      O: { value: 15.999, interval: [15.99903, 15.99977] },
      Mg: { value: 24.305, interval: [24.304, 24.307] },
      Si: { value: 28.085, interval: [28.084, 28.086] },
      S: { value: 32.06, interval: [32.059, 32.076] },
      Cl: { value: 35.45, interval: [35.446, 35.457] },
      Ar: { value: 39.95, interval: [39.792, 39.963] },
      Br: { value: 79.904, interval: [79.901, 79.907] },
      Tl: { value: 204.38, interval: [204.382, 204.385] },
      Pb: { value: 207.2, interval: [206.14, 207.94] },
    };
    expect(Object.keys(expected)).toHaveLength(14);
    for (const [symbol, { value, interval }] of Object.entries(expected)) {
      const el = byClass.get(symbol);
      expect(el, `${symbol} should exist`).toBeDefined();
      expect(el?.atomicMass.kind).toBe('conventional');
      expect(el?.atomicMass.value).toBeCloseTo(value, 6);
      expect(el?.atomicMass.uncertainty).toBeUndefined();
      expect(el?.atomicMass.interval).toBeDefined();
      expect(el?.atomicMass.interval?.[0]).toBeCloseTo(interval[0], 6);
      expect(el?.atomicMass.interval?.[1]).toBeCloseTo(interval[1], 6);
      expect(el?.atomicMass.interval?.[0]).toBeLessThan(el?.atomicMass.interval?.[1] ?? Infinity);
    }
  });

  it('has no interval for standard or longest-lived-isotope elements', () => {
    const byClass = new Map<string, Element>(elements.map((el) => [el.symbol, el]));
    expect(byClass.get('Fe')?.atomicMass.interval).toBeUndefined();
    expect(byClass.get('Tc')?.atomicMass.interval).toBeUndefined();
  });

  it('flags estimated/predicted fields via `estimated`, not silent guesses', () => {
    const byClass = new Map<string, Element>(elements.map((el) => [el.symbol, el]));
    expect(byClass.get('Ac')?.estimated).toEqual(
      expect.arrayContaining(['boilingPoint', 'density']),
    );
    // meltingPoint was an estimate (1500 K), replaced by 1323 K (1050 °C: RSC, Merck Index), so it is no longer flagged as estimated.
    expect(byClass.get('Ac')?.estimated).not.toContain('meltingPoint');
    expect(byClass.get('Ac')?.meltingPoint).toBe(1323);
    expect(byClass.get('At')?.estimated).toContain('meltingPoint');
    expect(byClass.get('Fm')?.estimated).toContain('ionizationEnergies');
    expect(byClass.get('Md')?.estimated).toContain('ionizationEnergies');
    expect(byClass.get('Rf')?.estimated).toEqual(
      expect.arrayContaining(['electronConfiguration', 'shells']),
    );
    expect(byClass.get('Fe')?.estimated).toBeUndefined();
  });

  it('every field listed in `estimated` has a non-null value on that element', () => {
    for (const el of elements) {
      for (const field of el.estimated ?? []) {
        const value = el[field];
        expect(
          value,
          `${el.symbol} (Z=${String(el.atomicNumber)}): \`estimated\` lists "${field}", ` +
            `but that field is null/undefined`,
        ).not.toBeNull();
        expect(value).not.toBeUndefined();
      }
    }
  });

  it('has Ge and Sn electronAffinity restored per Andersen/Haugen/Hotop 1999, Table 3', () => {
    // T. Andersen, H. K. Haugen, H. Hotop, "Binding Energies in Atomic
    // Negative Ions: III", J. Phys. Chem. Ref. Data 28, 1511 (1999), Table 3
    // recommended electron affinities (not PubChem's, which disagree):
    //   Ge: 1.232 712(15) eV
    //   Sn: 1.112 066(15) eV
    const GE_EA_EV = 1.232712;
    const SN_EA_EV = 1.112066;
    const EV_TO_KJ_MOL = 96.48533212;

    const byClass = new Map<string, Element>(elements.map((el) => [el.symbol, el]));
    expect(byClass.get('Ge')?.electronAffinity).toBe(118.9);
    expect(byClass.get('Sn')?.electronAffinity).toBe(107.3);

    const geDiff = Math.abs((byClass.get('Ge')?.electronAffinity ?? 0) - GE_EA_EV * EV_TO_KJ_MOL);
    const snDiff = Math.abs((byClass.get('Sn')?.electronAffinity ?? 0) - SN_EA_EV * EV_TO_KJ_MOL);
    expect(geDiff).toBeLessThanOrEqual(0.1);
    expect(snDiff).toBeLessThanOrEqual(0.1);
  });

  it('withholds atomicRadius for every element until the Slater 1964 table is checked', () => {
    for (const el of elements) {
      expect(el.atomicRadius, `${el.symbol}: atomicRadius must stay null for now`).toBeNull();
    }
  });

  it('boilingPoint is strictly greater than meltingPoint when both are known', () => {
    for (const el of elements) {
      if (el.meltingPoint !== null && el.boilingPoint !== null) {
        expect(
          el.boilingPoint,
          `${el.symbol}: boilingPoint (${String(el.boilingPoint)}) should be > meltingPoint (${String(el.meltingPoint)})`,
        ).toBeGreaterThan(el.meltingPoint);
      }
    }
  });

  it('atomicRadius and covalentRadius are never equal when both are known', () => {
    for (const el of elements) {
      if (el.atomicRadius !== null && el.covalentRadius !== null) {
        expect(
          el.atomicRadius,
          `${el.symbol}: atomicRadius and covalentRadius should not be equal (${String(el.atomicRadius)})`,
        ).not.toBe(el.covalentRadius);
      }
    }
  });

  it('withholds vdwRadius for every element until a single published scale is chosen and checked', () => {
    for (const el of elements) {
      expect(el.vdwRadius, `${el.symbol}: vdwRadius must stay null for now`).toBeNull();
    }
  });

  it('known reference elements have the expected key properties', () => {
    const byClass = new Map<string, Element>(elements.map((el) => [el.symbol, el]));
    expect(byClass.get('H')?.atomicMass.value).toBeCloseTo(1.008, 3);
    expect(byClass.get('Fe')?.electronConfiguration).toBe('[Ar] 3d6 4s2');
    expect(byClass.get('Fe')?.shells).toEqual([2, 8, 14, 2]);
    expect(byClass.get('Au')?.shells).toEqual([2, 8, 18, 32, 18, 1]);
    expect(byClass.get('Pd')?.electronConfiguration).toBe('[Kr] 4d10');
    expect(byClass.get('O')?.category).toBe('reactive-nonmetal');
    expect(byClass.get('Og')?.atomicNumber).toBe(118);
  });
});
