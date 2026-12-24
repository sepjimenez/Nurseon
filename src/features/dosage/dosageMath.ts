export type CalculationKind = 'tablets' | 'liquid' | 'weight' | 'pump' | 'gravity' | 'conversion';
export type Conversion = 'g-mg' | 'mg-mcg' | 'l-ml' | 'lb-kg' | 'mg-g' | 'mcg-mg' | 'ml-l' | 'kg-lb';
export type CalculationOptions = { basis: 'dose' | 'day'; conversion: Conversion };
export const defaultOptions: CalculationOptions = { basis: 'dose', conversion: 'g-mg' };
export const conversions: Record<Conversion, { label: string; factor: number; from: string; to: string }> = {
 'g-mg': { label: 'g -> mg', factor: 1000, from: 'g', to: 'mg' },
 'mg-mcg': { label: 'mg -> mcg', factor: 1000, from: 'mg', to: 'mcg' },
 'l-ml': { label: 'L -> mL', factor: 1000, from: 'L', to: 'mL' },
 'lb-kg': { label: 'lb -> kg (practice approximation)', factor: 1 / 2.2, from: 'lb', to: 'kg' },
 'mg-g': { label: 'mg -> g', factor: 0.001, from: 'mg', to: 'g' },
 'mcg-mg': { label: 'mcg -> mg', factor: 0.001, from: 'mcg', to: 'mg' },
 'ml-l': { label: 'mL -> L', factor: 0.001, from: 'mL', to: 'L' },
 'kg-lb': { label: 'kg -> lb (practice approximation)', factor: 2.2, from: 'kg', to: 'lb' },
};
export const calculationKinds: { id: CalculationKind; label: string; formula: string }[] = [
 { id: 'tablets', label: 'Tablet dosage', formula: 'Tablets = exercise dose (mg) / strength (mg/tablet)' },
 { id: 'liquid', label: 'Liquid medication', formula: 'Volume (mL) = exercise dose (mg) / stock amount (mg) x stock volume (mL)' },
 { id: 'weight', label: 'Weight-based dosage', formula: 'mg/dose = kg x mg/kg/dose; or kg x mg/kg/day / doses/day' },
 { id: 'pump', label: 'IV pump rate', formula: 'mL/h = volume (mL) / duration (hours)' },
 { id: 'gravity', label: 'IV gravity flow rate', formula: 'gtt/min = volume (mL) x drop factor (gtt/mL) / duration (minutes)' },
 { id: 'conversion', label: 'Unit conversions', formula: 'Multiply by the conversion factor; cancel the original unit.' },
];
export function fieldsFor(kind: CalculationKind, options: CalculationOptions) {
 switch (kind) {
 case 'tablets': return ['Exercise dose (mg)', 'Tablet strength (mg/tablet)'];
 case 'liquid': return ['Exercise dose (mg)', 'Stock amount (mg)', 'Stock volume (mL)'];
 case 'weight': return ['Fictional weight (kg)', options.basis === 'day' ? 'Daily exercise amount (mg/kg/day)' : 'Per-dose exercise amount (mg/kg/dose)', ...(options.basis === 'day' ? ['Doses per day (whole number)'] : [])];
 case 'pump': return ['Exercise volume (mL)', 'Duration (hours)'];
 case 'gravity': return ['Exercise volume (mL)', 'Duration (minutes)', 'Drop factor (gtt/mL)'];
 case 'conversion': return ['Amount (' + conversions[options.conversion].from + ')'];
 }
}
export const formatNumber = (value: number) => Number(value.toFixed(6)).toString();
export type CalculationResult = { value: number; answer: number; unit: string; steps: string[]; rounding: string };
export function calculate(kind: CalculationKind, values: number[], options: CalculationOptions): CalculationResult {
 if (values.length !== fieldsFor(kind, options).length || values.some((v) => !Number.isFinite(v) || v <= 0)) throw new Error('Enter a finite number greater than zero in every field.');
 if (kind === 'weight' && options.basis === 'day' && !Number.isInteger(values[2])) throw new Error('Doses per day must be a whole number.');
 const [a, b, c] = values;
 let value: number;
 let unit: string;
 let steps: string[];
 switch (kind) {
 case 'tablets':
 value = a / b; unit = 'tablets';
 steps = ['Both amounts use mg, so no unit conversion is needed.', `${a} mg / ${b} mg/tablet = ${formatNumber(value)} tablets.`, 'A fractional result does not establish that a tablet can be split. This exercise does not evaluate the formulation.']; break;
 case 'liquid':
 value = a / b * c; unit = 'mL';
 steps = [`Stock concentration: ${b} mg in ${c} mL.`, `${a} mg x (${c} mL / ${b} mg) = ${formatNumber(value)} mL.`, 'The mg units cancel, leaving mL.']; break;
 case 'weight':
 value = a * b / (options.basis === 'day' ? c : 1); unit = 'mg/dose';
 steps = options.basis === 'day' ? [`${a} kg x ${b} mg/kg/day = ${formatNumber(a * b)} mg/day.`, `${formatNumber(a * b)} mg/day / ${c} doses/day = ${formatNumber(value)} mg/dose.`] : [`${a} kg x ${b} mg/kg/dose = ${formatNumber(value)} mg/dose.`, 'This is a per-dose amount; do not divide it by a daily frequency.'];
 steps.push('This computes an exercise amount only; no medication-specific dose limits have been assessed.'); break;
 case 'pump':
 value = a / b; unit = 'mL/h';
 steps = ['Confirm the duration is in hours.', `${a} mL / ${b} h = ${formatNumber(value)} mL/h.`]; break;
 case 'gravity':
 value = a * c / b; unit = 'gtt/min';
 steps = [`${a} mL x ${c} gtt/mL = ${formatNumber(a * c)} gtt.`, `${formatNumber(a * c)} gtt / ${b} min = ${formatNumber(value)} gtt/min.`, 'Round only the final result to a whole drop per minute.']; break;
 case 'conversion': {
 const conversion = conversions[options.conversion];
 value = a * conversion.factor; unit = conversion.to;
 steps = [`Start with ${a} ${conversion.from}.`, `${a} x ${formatNumber(conversion.factor)} = ${formatNumber(value)} ${unit}.`, options.conversion.includes('lb') ? 'This exercise uses the approximation 1 kg = 2.2 lb; intermediate calculations retain full precision.' : 'The original unit cancels; check the direction of conversion.']; break;
 }
 }
 if (!Number.isFinite(value) || value <= 0 || value > 1e12) throw new Error("The result is outside this practice tool's supported range. Check the values and units.");
 const decimals = kind === 'gravity' ? 0 : kind === 'tablets' || kind === 'conversion' ? 6 : 2;
 const answer = Number(value.toFixed(decimals));
 if (answer === 0) throw new Error("The result rounds to zero at this exercise's precision. Check the values and units.");
 return { value, answer, unit, steps, rounding: kind === 'gravity' ? 'Round to the nearest whole gtt/min.' : decimals === 6 ? 'Use up to 6 decimal places; do not round tablets to a whole tablet.' : 'Round the final answer to 2 decimal places; omit trailing zeros.' };
}
export function answerMatches(input: string, answer: number) {
  const raw = input.trim().replace(',', '.');
  if (raw === '') return false;
  const n = Number(raw);
  if (!Number.isFinite(n)) return false;
  const tol = Number.EPSILON * Math.max(1, Math.abs(answer)) * 4;
  return Math.abs(n - answer) <= tol;
}

export function practiceExercise(kind: CalculationKind, index: number) {
 const variant = index % 3;
 const options: CalculationOptions = { basis: variant === 1 ? 'day' : 'dose', conversion: (['g-mg', 'lb-kg', 'ml-l'] as const)[variant] };
 const values: Record<CalculationKind, number[][]> = {
 tablets: [[500, 250], [750, 250], [125, 250]],
 liquid: [[250, 125, 5], [180, 120, 5], [75, 100, 2]],
 weight: [[20, 5], [24, 30, 3], [18, 7.5]],
 pump: [[1000, 8], [500, 6], [250, 2]],
 gravity: [[1000, 480, 15], [500, 240, 20], [100, 60, 60]],
 conversion: [[0.75], [154], [250]],
 };
 return { values: values[kind][variant], options };
}
