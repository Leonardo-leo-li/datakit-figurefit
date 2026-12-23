'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const FigureFit = require('./figurefit.js');

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) <= 1e-12 * Math.abs(expected),
    `Expected ${expected}, got ${actual}`);
}

test('print dimensions preserve the aspect ratio and precision', () => {
  const result = FigureFit.check(1200, 800, 85, 300);
  close(result.ppi, 1200 * 25.4 / 85);
  close(result.maxWidthMm, 101.6);
  close(result.printHeightMm, 85 * 2 / 3);
  assert.equal(result.minWidthPx, 1004);
  assert.equal(result.missingPx, 0);
  assert.equal(result.pass, true);
});

test('exactly three inches at 600 PPI passes with either input type', () => {
  const exact = FigureFit.check(1800, 1200, 76.2, 600);
  assert.deepEqual(FigureFit.check('1800', '1200', '76.2', '600'), exact);
  assert.equal(exact.pass, true);
  assert.equal(exact.minWidthPx, 1800);
  assert.equal(exact.missingPx, 0);
  close(exact.ppi, 600);
});

test('one pixel short fails even when the displayed PPI rounds up', () => {
  const result = FigureFit.check(1003, 700, 85, 300);
  assert.equal(Math.round(result.ppi), 300);
  assert.equal(result.pass, false);
  assert.equal(result.missingPx, 1);
});

test('minimum width is the first passing pixel across sizes and targets', () => {
  // Integer micrometres let us check both inequalities without rounding.
  for (const um of [1, 127, 25400, 76200, 85001, 179999, 254000, 10000000]) {
    for (const target of [1, 72, 300, 600, 1200, 10000]) {
      const mm = um / 1000;
      const { minWidthPx: min } = FigureFit.check(1, 1000000, mm, target);
      assert.ok(Number.isInteger(min));
      assert.ok((min - 1) * 25400 < um * target && min * 25400 >= um * target);
      for (const width of [1, min - 1, min, min + 1, 1000000]) {
        if (width < 1 || width > 1000000) continue;
        const r = FigureFit.check(width, 1, mm, target);
        assert.equal(r.pass, width * 25400 >= um * target);
        assert.equal(r.missingPx, Math.max(0, min - width));
      }
    }
  }
});

const invalid = {
  widthPx: [1.5, 1000001],
  heightPx: ['1.25', '1000001'],
  printMm: ['0.0001', 12.3456, 10000.001],
  targetPpi: [300.5, 10001],
};

for (const [index, field] of Object.keys(invalid).entries()) {
  test(`invalid ${field} reports the offending field`, () => {
    const args = [1200, 800, 85, 300];
    for (const value of [null, undefined, '', ' ', true, false, '1e2', '3x',
      NaN, Infinity, 0, -1, ...invalid[field]]) {
      args[index] = value;
      assert.throws(() => FigureFit.check(...args),
        error => error instanceof RangeError && error.field === field,
        `Unexpected validation result for ${field} = ${String(value)}`);
    }
  });
}
