import { describe, it, expect } from 'vitest';

import { cellToWorld } from './BoardTiles';

describe('cellToWorld', () => {
  it('maps cell 1 to bottom-left corner of the board', () => {
    const [x, , z] = cellToWorld(1);
    // Cell 1 is row 0, col 0 -> x = -4.5, z = -4.5
    expect(x).toBeCloseTo(-4.5);
    expect(z).toBeCloseTo(-4.5);
  });

  it('maps cell 10 to bottom-right corner', () => {
    const [x, , z] = cellToWorld(10);
    // Cell 10 is row 0, col 9 -> x = 4.5, z = -4.5
    expect(x).toBeCloseTo(4.5);
    expect(z).toBeCloseTo(-4.5);
  });

  it('maps cell 11 to second row right side (snaking)', () => {
    const [x, , z] = cellToWorld(11);
    // Cell 11 is row 1 (odd), col = 9 -> x = 4.5, z = -3.5
    expect(x).toBeCloseTo(4.5);
    expect(z).toBeCloseTo(-3.5);
  });

  it('maps cell 20 to second row left side (snaking)', () => {
    const [x, , z] = cellToWorld(20);
    // Cell 20 is row 1 (odd), col = 0 -> x = -4.5, z = -3.5
    expect(x).toBeCloseTo(-4.5);
    expect(z).toBeCloseTo(-3.5);
  });

  it('maps cell 100 to top-left corner', () => {
    const [x, , z] = cellToWorld(100);
    // Cell 100 is row 9 (odd), col = 0 -> x = -4.5, z = 4.5
    expect(x).toBeCloseTo(-4.5);
    expect(z).toBeCloseTo(4.5);
  });

  it('always returns a y value of 0.075 (half tile height)', () => {
    for (const cell of [1, 50, 100]) {
      const [, y] = cellToWorld(cell);
      expect(y).toBeCloseTo(0.075);
    }
  });
});
