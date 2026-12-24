interface BodyRegion {
  id: string;
  label: string;
  path: string;
  labelX: number;
  labelY: number;
  mirror?: boolean;
}

const torso: BodyRegion[] = [
  {
    id: 'head',
    label: 'Head',
    labelX: 150,
    labelY: 55,
    path: 'M118 49 Q118 14 150 14 Q182 14 182 49 L178 71 Q163 96 150 96 Q137 96 122 71 Z',
  },
  {
    id: 'neck',
    label: 'Neck',
    labelX: 150,
    labelY: 108,
    path: 'M134 91 Q150 104 166 91 L169 110 L191 121 L109 121 L131 110 Z',
  },
  {
    id: 'chest',
    label: 'Chest',
    labelX: 150,
    labelY: 170,
    path: 'M109 123 H191 L206 158 Q206 188 196 219 H104 Q94 188 94 158 Z',
  },
  {
    id: 'abdomen',
    label: 'Abdomen',
    labelX: 150,
    labelY: 256,
    path: 'M104 221 H196 Q190 255 205 291 H95 Q110 255 104 221 Z',
  },
  {
    id: 'pelvis',
    label: 'Pelvis',
    labelX: 150,
    labelY: 315,
    path: 'M95 293 H205 L213 335 L161 354 H139 L87 335 Z',
  },
];
// Left and right use the same outline reflected around the midline at x = 150.
const limbs: BodyRegion[] = [
  {
    id: 'shoulder',
    label: 'Shoulder',
    labelX: 48,
    labelY: 142,
    path: 'M107 123 Q66 126 69 174 L91 177 L92 158 Z',
  },
  {
    id: 'upper_arm',
    label: 'Upper arm',
    labelX: 45,
    labelY: 214,
    path: 'M68 176 L91 179 Q88 208 74 244 L51 240 Q54 193 68 176 Z',
  },
  {
    id: 'forearm',
    label: 'Forearm',
    labelX: 26,
    labelY: 284,
    path: 'M51 242 L74 246 Q69 277 42 323 L27 318 Q33 264 51 242 Z',
  },
  {
    id: 'hand',
    label: 'Hand',
    labelX: 21,
    labelY: 349,
    path: 'M27 320 L43 325 L45 353 L38 347 Q24 390 10 368 L15 341 Z',
  },
  {
    id: 'thigh',
    label: 'Thigh',
    labelX: 114,
    labelY: 402,
    path: 'M87 337 L138 356 Q149 386 132 460 L96 460 Q78 398 87 337 Z',
  },
  {
    id: 'knee',
    label: 'Knee',
    labelX: 114,
    labelY: 475,
    path: 'M96 462 H132 Q136 473 131 488 H97 Q92 473 96 462 Z',
  },
  {
    id: 'leg',
    label: 'Leg',
    labelX: 114,
    labelY: 542,
    path: 'M97 490 H131 Q141 522 125 573 L124 606 H102 L101 576 Q85 514 97 490 Z',
  },
  {
    id: 'foot',
    label: 'Foot',
    labelX: 106,
    labelY: 623,
    path: 'M102 608 H124 L126 630 Q105 642 79 633 Q74 623 102 608 Z',
  },
];
export const BODY_REGIONS = [
  ...torso,
  ...limbs.flatMap((region) => [
    { ...region, id: region.id + '_l' },
    { ...region, id: region.id + '_r', mirror: true },
  ]),
];
