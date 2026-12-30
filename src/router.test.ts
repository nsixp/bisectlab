import { describe, expect, it } from 'vitest';
import { parseRoute } from './router';

describe('parseRoute', () => {
  it('hash kosong atau akar menjadi /', () => {
    expect(parseRoute('')).toBe('/');
    expect(parseRoute('#')).toBe('/');
    expect(parseRoute('#/')).toBe('/');
  });

  it('mengenali rute yang valid', () => {
    expect(parseRoute('#/cari')).toBe('/cari');
    expect(parseRoute('#/benchmark')).toBe('/benchmark');
    expect(parseRoute('#/analisis')).toBe('/analisis');
  });

  it('rute tak dikenal jatuh ke /', () => {
    expect(parseRoute('#/lain')).toBe('/');
    expect(parseRoute('#/cari/extra')).toBe('/');
  });
});
