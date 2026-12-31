import { describe, expect, it } from 'vitest';
import {
  amountFormat,
  formatSafe,
  numberFormat,
  preciseTimeFormat,
  priceFormat,
  timeFormat,
} from './format';

describe('format', () => {
  it('memformat angka, harga, dan waktu dengan locale yang benar', () => {
    expect(priceFormat.format(1234.5)).toBe('$1,234.50');
    expect(amountFormat.format(1234.5)).toBe('1,234.50');
    expect(numberFormat.format(100000)).toBe('100.000');
    expect(timeFormat.format(1.234)).toBe('1,23');
    expect(preciseTimeFormat.format(1.2345)).toBe('1,235');
  });

  it('formatSafe menangani NaN, Infinity, dan -0', () => {
    expect(formatSafe(priceFormat, Number.NaN)).toBe('—');
    expect(formatSafe(numberFormat, Number.POSITIVE_INFINITY, 'N/A')).toBe(
      'N/A',
    );
    expect(formatSafe(priceFormat, -0)).toBe('$0.00');
    expect(formatSafe(timeFormat, -0)).toBe('0,00');
  });
});
