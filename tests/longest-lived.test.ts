import { describe, expect, it } from 'vitest';
import { getElements } from '../src/index.js';
import { ISOTOPES } from '../src/isotopes/data.js';

describe('longest-lived isotope consistency', () => {
  it('stored atomicMass.value of unstable elements is a mass number present in the isotope dataset', () => {
    const mismatches: string[] = [];
    for (const el of getElements()) {
      if (el.atomicMass.kind !== 'longest-lived-isotope') continue;
      const found = ISOTOPES.some(
        (iso) => iso.atomicNumber === el.atomicNumber && iso.massNumber === el.atomicMass.value,
      );
      if (!found) {
        mismatches.push(`${el.symbol}: ${String(el.atomicMass.value)}`);
      }
    }
    expect(mismatches).toEqual([]);
  });
});
