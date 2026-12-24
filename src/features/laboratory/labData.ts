export const labCategories = ['CBC', 'Electrolytes', 'Renal function', 'Liver function', 'Blood glucose', 'ABG interpretation'] as const;
export type LabCategory = typeof labCategories[number];
export type ReferenceRange = { population: string; low: number; high: number; source: string; url: string };
export type LabTest = {
 id: string; name: string; category: LabCategory; unit: string; specimen: string;
 measures: string; lowMeaning: string; highMeaning: string; context: string; ranges: ReferenceRange[];
};
const iowa = 'https://www.healthcare.uiowa.edu/path_handbook/appendix/heme/pediatric_normals.html';
const cbc = 'https://my.clevelandclinic.org/health/diagnostics/4053-complete-blood-count';
const alt = 'https://www.healthcare.uiowa.edu/path_handbook/rhandbook/test71.html';
const pediatric = (population: string, low: number, high: number): ReferenceRange => ({ population, low, high, source: 'University of Iowa - Pediatric reference appendix', url: iowa });
const cleveland = (population: string, low: number, high: number): ReferenceRange => ({ population, low, high, source: 'Cleveland Clinic - CBC reference', url: cbc });
export const labTests: LabTest[] = [
 {
 id: 'sodium', name: 'Sodium', category: 'Electrolytes', unit: 'mEq/L', specimen: 'Serum / plasma; ion-selective electrode',
 measures: 'An extracellular electrolyte that helps regulate water balance and nerve function.',
 lowMeaning: 'May reflect excess water relative to sodium; interpret with fluid status and osmolality.',
 highMeaning: 'May reflect a water deficit relative to sodium.',
 context: 'Assess trends, glucose, hydration, and symptoms. The speed of a change can matter as much as its magnitude.',
 ranges: [
 { population: 'All ages, default method', low: 135, high: 145, source: 'UW Medicine - Sodium', url: 'https://testguide.labmed.uw.edu/view/NA' },
 { population: 'All ages, FH3 COBAS PUR 1 method', low: 136, high: 145, source: 'UW Medicine - Sodium (method-specific)', url: 'https://testguide.labmed.uw.edu/view/NA' },
 ],
 },
 {
 id: 'bun', name: 'Blood urea nitrogen (BUN)', category: 'Renal function', unit: 'mg/dL', specimen: 'Serum / plasma',
 measures: 'Nitrogen in urea, a protein metabolism product cleared by the kidneys.',
 lowMeaning: 'May occur with reduced protein intake, reduced urea production, or dilution.',
 highMeaning: 'May accompany reduced kidney filtration, dehydration, or increased protein breakdown.',
 context: 'Review with creatinine, fluid status, and trends. BUN and urea are different reported quantities; do not interchange their numeric results.',
 ranges: [{ population: 'All ages in this laboratory guide', low: 8, high: 21, source: 'UW Medicine - Blood urea nitrogen', url: 'https://testguide.labmed.uw.edu/view/BUN' }],
 },
 {
 id: 'hb', name: 'Hemoglobin', category: 'CBC', unit: 'g/dL', specimen: 'Whole blood',
 measures: 'Oxygen-carrying protein in red blood cells.',
 lowMeaning: 'May accompany blood loss, iron deficiency, or reduced red cell production.',
 highMeaning: 'May accompany hemoconcentration or increased red cell production.',
 context: 'Interpret with hematocrit, red cell indices, hydration, symptoms, and trends. Pregnancy and altitude affect interpretation.',
 ranges: [pediatric('Birth-1 month', 13.4, 19.9), pediatric('2-3 months', 9, 14.1), pediatric('1-5 years', 10.9, 15), pediatric('5-11 years', 11.9, 15), cleveland('Adult female / estrogen reference', 11.5, 15.5), cleveland('Adult male / testosterone reference', 13, 17)],
 },
 {
 id: 'wbc', name: 'White blood cell count', category: 'CBC', unit: 'x10^3/uL', specimen: 'Whole blood',
 measures: 'Number of circulating white blood cells involved in immune responses.',
 lowMeaning: 'Can occur with marrow suppression, medications, or some infections.',
 highMeaning: 'Can occur with infection, inflammation, stress, or marrow disorders.',
 context: 'The differential and absolute neutrophil count add information that the total count alone cannot provide.',
 ranges: [pediatric('Birth-1 month', 9, 30), pediatric('1-2 years', 6, 17), cleveland('Adults (general example)', 4, 10)],
 },
 {
 id: 'platelets', name: 'Platelet count', category: 'CBC', unit: 'x10^3/uL', specimen: 'Whole blood',
 measures: 'Cell fragments that help form the initial clot.',
 lowMeaning: 'May increase bleeding risk; reduced production, destruction, or sample clumping can contribute.',
 highMeaning: 'May be reactive to inflammation or associated with a marrow disorder.',
 context: 'Count does not measure platelet function. Compare the same age group across laboratories.',
 ranges: [
 { population: '2-7 years', low: 250, high: 550, source: 'UW Medicine - Platelet count', url: 'https://labmed.uw.edu/test-guide/view/PLT' },
 { population: '12 years and older', low: 150, high: 400, source: 'UW Medicine - Platelet count', url: 'https://labmed.uw.edu/test-guide/view/PLT' },
 { population: '2-99 years', low: 150, high: 400, source: 'Cleveland Clinic Laboratories - Platelet count', url: 'https://clevelandcliniclabs.com/test/platelet-count/' },
 ],
 },
 {
 id: 'potassium', name: 'Potassium', category: 'Electrolytes', unit: 'mEq/L', specimen: 'Serum / plasma (check method)',
 measures: 'An electrolyte essential to nerve, muscle, and cardiac electrical activity.',
 lowMeaning: 'May follow gastrointestinal or renal losses and can affect muscle and heart function.',
 highMeaning: 'May reflect reduced renal excretion or cell shifts; hemolysis can cause a falsely high result.',
 context: 'Assess specimen quality, kidney function, medications, symptoms, and ECG findings. Reference limits are not critical-value thresholds.',
 ranges: [pediatric('Younger than 10 days', 3.5, 6), pediatric('Older than 10 days', 3.5, 5)],
 },
 {
 id: 'calcium', name: 'Total calcium', category: 'Electrolytes', unit: 'mg/dL', specimen: 'Serum / plasma (check method)',
 measures: 'Protein-bound and free calcium together.',
 lowMeaning: 'May reflect low albumin or disturbances of vitamin D, parathyroid, or renal function.',
 highMeaning: 'Can accompany parathyroid disease or other disorders affecting calcium balance.',
 context: 'Total calcium depends on albumin. Ionized calcium is a different measurement and uses a different interval.',
 ranges: [pediatric('1-6 years, male reference', 8.8, 10.6), pediatric('1-6 years, female reference', 8.5, 10.5)],
 },
 {
 id: 'creatinine', name: 'Creatinine', category: 'Renal function', unit: 'mg/dL', specimen: 'Serum / plasma (check method)',
 measures: 'A muscle metabolism product cleared mainly through the kidneys.',
 lowMeaning: 'May reflect low muscle mass; does not necessarily indicate kidney disease.',
 highMeaning: 'May reflect reduced filtration, but muscle mass and medications also influence the result.',
 context: 'Compare with baseline, urine output, and appropriate eGFR assessment. An in-range value does not exclude kidney disease.',
 ranges: [pediatric('2-12 months', 0.2, 0.4), pediatric('3-4 years', 0.3, 0.7), pediatric('16 years and older, male reference', 0.6, 1.2), pediatric('16 years and older, female reference', 0.5, 1)],
 },
 {
 id: 'alt', name: 'Alanine aminotransferase (ALT)', category: 'Liver function', unit: 'U/L', specimen: 'Plasma; P5P-activated assay for Iowa ranges',
 measures: 'An enzyme used as a marker of liver cell injury, rather than a direct measure of liver function.',
 lowMeaning: 'Low activity alone usually provides little evidence of liver injury.',
 highMeaning: 'May accompany hepatocellular injury; interpret with other liver tests and history.',
 context: 'Assay methods matter. Iowa updated these intervals in 2025-2026. A reference interval is not a diagnostic cutoff.',
 ranges: [
 ...[['1-12 years', 0, 28], ['Adult, male reference', 0, 50], ['Adult, female reference', 0, 35]].map(([population, low, high]) => ({ population: String(population), low: Number(low), high: Number(high), source: 'University of Iowa - ALT with P5P', url: alt })),
 { population: 'Adult, male reference', low: 5, high: 40, source: 'RCPA manual - Illustrative alternate reference', url: 'https://www.rcpa.edu.au/manuals/rcpa-manual/pathology-tests/a/alanine-aminotransferase' },
 ],
 },
 {
 id: 'albumin', name: 'Albumin', category: 'Liver function', unit: 'g/dL', specimen: 'Serum / plasma (check method)',
 measures: 'A liver-produced protein involved in transport and oncotic pressure.',
 lowMeaning: 'May accompany inflammation, protein loss, or reduced synthesis.',
 highMeaning: 'Often reflects hemoconcentration.',
 context: 'Albumin alone is not a nutrition assessment or a specific test for liver disease.',
 ranges: [pediatric('Birth-4 days', 2.8, 4.4), pediatric('14-18 years', 3.2, 4.5)],
 },
 {
 id: 'glucose', name: 'Blood glucose', category: 'Blood glucose', unit: 'mg/dL', specimen: 'Blood; confirm collection and assay with laboratory',
 measures: 'Circulating glucose available as metabolic fuel.',
 lowMeaning: 'May occur with glucose-lowering medication, reduced intake, or other metabolic illness.',
 highMeaning: 'May occur after meals, during stress, or with impaired glucose regulation.',
 context: 'These are teaching examples from the Iowa general chemistry appendix, not fasting diagnostic criteria or treatment targets. Fasting status, age, sample type, and collection timing matter. Nursery ranges differ.',
 ranges: [pediatric('Birth-1 month, general chemistry appendix', 50, 99), pediatric('1 month-adult, general chemistry appendix (not a fasting cutoff)', 65, 139)],
 },
 {
 id: 'ph', name: 'Arterial pH', category: 'ABG interpretation', unit: 'pH units', specimen: 'Arterial blood',
 measures: 'Acidity or alkalinity of arterial blood.',
 lowMeaning: 'Acidemia; assess PaCO2 and bicarbonate to identify the primary process.',
 highMeaning: 'Alkalemia; assess PaCO2 and bicarbonate to identify the primary process.',
 context: 'A pH within range can coexist with mixed acid-base disorders. Arterial, venous, and capillary samples are not interchangeable.',
 ranges: [pediatric('Birth-1 month, arterial', 7.32, 7.42), pediatric('Older than 1 month, arterial', 7.35, 7.45)],
 },
];

export function compareLabValue(value: number, low: number, high: number) {
 if (![value, low, high].every(Number.isFinite) || value < 0 || low < 0 || low >= high) return null;
 return value < low ? 'Below selected interval' : value > high ? 'Above selected interval' : 'Within selected interval';
}
