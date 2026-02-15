import { sum_to_n_a, sum_to_n_b, sum_to_n_c } from './sum';

describe('sum_to_n implementations', () => {
  const testCases = [
    { n: 0, expected: 0 },
    { n: 1, expected: 1 },
    { n: 5, expected: 15 },
    { n: 10, expected: 55 },
    { n: 100, expected: 5050 },
  ];

  describe('sum_to_n_a (Mathematical Formula)', () => {
    testCases.forEach(({ n, expected }) => {
      it(`should return ${expected} for n=${n}`, () => {
        expect(sum_to_n_a(n)).toBe(expected);
      });
    });
  });

  describe('sum_to_n_b (Iterative Loop)', () => {
    testCases.forEach(({ n, expected }) => {
      it(`should return ${expected} for n=${n}`, () => {
        expect(sum_to_n_b(n)).toBe(expected);
      });
    });
  });

  describe('sum_to_n_c (Recursion)', () => {
    testCases.forEach(({ n, expected }) => {
      it(`should return ${expected} for n=${n}`, () => {
        expect(sum_to_n_c(n)).toBe(expected);
      });
    });
  });

  describe('All implementations should return same result', () => {
    [1, 5, 10, 50, 100].forEach((n) => {
      it(`all implementations match for n=${n}`, () => {
        const a = sum_to_n_a(n);
        const b = sum_to_n_b(n);
        const c = sum_to_n_c(n);
        expect(a).toBe(b);
        expect(b).toBe(c);
      });
    });
  });
});
