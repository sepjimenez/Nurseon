import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, answerMatches, defaultOptions, conversions, calculationKinds, practiceExercise } from '../src/features/dosage/dosageMath.ts';
import { compareLabValue, labTests, labCategories } from '../src/features/laboratory/labData.ts';
import { labCases } from '../src/features/laboratory/labCases.ts';

test('tablet and liquid calculations retain units and fractional tablets', () => {
  assert.equal(calculate('tablets', [125, 250], defaultOptions).answer, 0.5);
  assert.equal(calculate('liquid', [250, 125, 5], defaultOptions).answer, 10);
  assert.equal(calculate('liquid', [180, 120, 5], defaultOptions).unit, 'mL');
});
test('per-day and per-dose amounts cannot be silently interchanged', () => {
  assert.equal(calculate('weight', [24, 30], defaultOptions).answer, 720);
  assert.equal(calculate('weight', [24, 30, 3], { ...defaultOptions, basis: 'day' }).answer, 240);
  assert.throws(() => calculate('weight', [24, 30, 2.5], { ...defaultOptions, basis: 'day' }), /whole number/);
  assert.throws(() => calculate('weight', [24, 30], { ...defaultOptions, basis: 'day' }));
});
test('IV calculations distinguish hours from minutes and round only the answer', () => {
  const pump = calculate('pump', [500, 6], defaultOptions);
  assert.equal(pump.answer, 83.33);
  assert.ok(pump.value > pump.answer);
  assert.equal(calculate('gravity', [1000, 480, 15], defaultOptions).answer, 31);
  assert.equal(calculate('gravity', [500, 240, 20], defaultOptions).answer, 42);
});
test('all conversion directions and the stated pound approximation', () => {
  const expected = { 'g-mg': 1000, 'mg-mcg': 1000, 'l-ml': 1000, 'lb-kg': 0.454545, 'mg-g': 0.001, 'mcg-mg': 0.001, 'ml-l': 0.001, 'kg-lb': 2.2 };
  for (const conversion of Object.keys(conversions)) assert.equal(calculate('conversion', [1], { ...defaultOptions, conversion }).answer, expected[conversion]);
  assert.equal(calculate('conversion', [154], { ...defaultOptions, conversion: 'lb-kg' }).answer, 70);
});
test('invalid inputs, overflow, zero denominators, and zero-rounded results are rejected', () => {
  for (const value of [0, -1, NaN, Infinity]) {
    assert.throws(() => calculate('tablets', [500, value], defaultOptions));
    assert.throws(() => calculate('liquid', [value, 125, 5], defaultOptions));
  }
  assert.throws(() => calculate('pump', [1e308, 1e-308], defaultOptions));
  assert.throws(() => calculate('pump', [0.001, 100], defaultOptions), /rounds to zero/);
});
test('answer checks reject blank, nonfinite, and incorrectly rounded responses', () => {
  assert.ok(answerMatches('83.330', 83.33));
  for (const input of ['', ' ', 'Infinity', 'NaN', '83.333', '83.34']) assert.equal(answerMatches(input, 83.33), false);
});
test('every topic has three valid exercises with independently specified answers', () => {
  const expected = { tablets: [2, 3, 0.5], liquid: [10, 7.5, 1.5], weight: [100, 240, 135], pump: [125, 83.33, 125], gravity: [31, 42, 100], conversion: [750, 70, 0.25] };
  for (const { id } of calculationKinds) for (let i = 0; i < 3; i++) {
    const exercise = practiceExercise(id, i);
    assert.equal(calculate(id, exercise.values, exercise.options).answer, expected[id][i]);
  }
});
test('laboratory comparison includes boundaries and rejects malformed intervals', () => {
  assert.equal(compareLabValue(3.4, 3.5, 5), 'Below selected interval');
  assert.equal(compareLabValue(5.1, 3.5, 5), 'Above selected interval');
  for (const value of [3.5, 4, 5]) assert.equal(compareLabValue(value, 3.5, 5), 'Within selected interval');
  for (const values of [[4, 5, 3], [4, 3, 3], [NaN, 3, 5], [Infinity, 3, 5], [-1, 3, 5]]) assert.equal(compareLabValue(...values), null);
});
test('the same result changes classification with age or laboratory method', () => {
  const child = labTests.find((t) => t.id === 'creatinine').ranges[1];
  const adult = labTests.find((t) => t.id === 'creatinine').ranges[2];
  assert.equal(compareLabValue(1, child.low, child.high), 'Above selected interval');
  assert.equal(compareLabValue(1, adult.low, adult.high), 'Within selected interval');
  const sodium = labTests.find((t) => t.id === 'sodium');
  assert.equal(compareLabValue(135, sodium.ranges[0].low, sodium.ranges[0].high), 'Within selected interval');
  assert.equal(compareLabValue(135, sodium.ranges[1].low, sodium.ranges[1].high), 'Below selected interval');
});
test('every laboratory topic has sourced ranges and answerable patient cases', () => {
  for (const category of labCategories) {
    assert.ok(labTests.some((t) => t.category === category));
    assert.ok(labCases.some((c) => c.category === category));
  }
  for (const t of labTests) for (const r of t.ranges) {
    assert.ok(r.population && r.source && r.url.startsWith('https://'));
    assert.ok(r.low < r.high);
  }
  for (const c of labCases) assert.ok(c.options[c.answer] && c.rationale);
});
