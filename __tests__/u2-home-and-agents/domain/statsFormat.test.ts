import {
  formatKpi,
  lossRatio,
  percentChange,
  toneForChange,
  toneForLossRatio,
  toneWord,
} from '../../../src/domain/statsFormat';

describe('formatKpi (K, M, B display)', () => {
  it.each([
    [0, '0'],
    [0.00009, '0'],
    [NaN, '0'],
    [7, '7'],
    [999, '999'],
    [1000, '1.0K'],
    [100200, '100.2K'],
    [1000000, '1.0M'],
    [2500000, '2.5M'],
    [1000000000, '1.0B'],
    [-1500, '-1.5K'],
    [-42, '-42'],
  ])('shows %p as %p', (value, text) => {
    expect(formatKpi(value)).toBe(text);
  });
});

describe('percentChange', () => {
  it('is delta over value times 100, rounded', () => {
    expect(percentChange(200, 10)).toBe(5);
    expect(percentChange(200, -7)).toBe(-4);
  });

  it('rounds half away from zero', () => {
    expect(percentChange(200, 1)).toBe(1);
    expect(percentChange(200, -1)).toBe(-1);
  });

  it('is 0 for a value below 0.0001 in size', () => {
    expect(percentChange(0, 10)).toBe(0);
    expect(percentChange(0.00005, 10)).toBe(0);
  });

  it('is 0 when both delta and value sit at the 0.00001 start', () => {
    expect(percentChange(0.00001, 0.00001)).toBe(0);
  });

  it('is limited to 999 and -999', () => {
    expect(percentChange(1, 50)).toBe(999);
    expect(percentChange(1, -50)).toBe(-999);
  });
});

describe('lossRatio', () => {
  it('is incurred loss over earned premium as a whole percent', () => {
    expect(lossRatio(60, 100)).toBe(60);
    expect(lossRatio(1, 3)).toBe(33);
  });

  it('is 0 when earned premium is 0 or tiny', () => {
    expect(lossRatio(10, 0)).toBe(0);
    expect(lossRatio(10, 0.00005)).toBe(0);
  });

  it('is 0 when incurred loss is at the 0.00001 start', () => {
    expect(lossRatio(0.00001, 100)).toBe(0);
  });

  it('is limited to 999 and -999', () => {
    expect(lossRatio(100000, 1)).toBe(999);
    expect(lossRatio(-100000, 1)).toBe(-999);
  });
});

describe('tones', () => {
  it.each([
    [5, 'green'],
    [4, 'yellow'],
    [0, 'yellow'],
    [-1, 'orange'],
    [-5, 'orange'],
    [-6, 'red'],
  ])('change %p is %p', (change, tone) => {
    expect(toneForChange(change)).toBe(tone);
  });

  it.each([
    [50, 'green'],
    [51, 'yellow'],
    [70, 'yellow'],
    [71, 'orange'],
    [90, 'orange'],
    [91, 'red'],
  ])('loss ratio %p is %p', (ratio, tone) => {
    expect(toneForLossRatio(ratio)).toBe(tone);
  });

  it('says each tone in words and nothing for none', () => {
    expect(toneWord('green')).toBe('good');
    expect(toneWord('yellow')).toBe('fair');
    expect(toneWord('orange')).toBe('watch');
    expect(toneWord('red')).toBe('poor');
    expect(toneWord('none')).toBe('');
  });
});
