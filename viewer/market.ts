import type { Species } from './catalog.ts'
// Measurements follow harvest.js. Optional limb values set foot spacing and horizontal leg center (mm).
export const market: Species[] = [
  ['Grapefruit slice', 'grapefruit-slice', '#ff9375', 0.98, [0.00079, -0.007, 0], [44, -8, 10]],
  ['Lime', 'lime', '#b4cd37', 0.7, [0.0009, 0, 0], [40, -9, 17]],
  ['Lychee', 'lychee', '#ee7d86', 0.48, [0.00092, 0.005, 0], [41, -9, 18]],
  ['Sweet potato', 'sweet-potato', '#ba7459', 1.08, [0.00078, 0, 0], [29, -9, 12, 8]],
  ['Cauliflower', 'cauliflower', '#ede5ad', 1.2, [0.00083, 0.004, 0.003], [48, -9, 15]],
  ['Fresno chili', 'fresno-chili', '#e7492b', 1.05, [0.00059, 0.002, 0], [29, -6, 5, 9]],
  ['Beetroot', 'beetroot', '#ed7794', 0.82, [0.00095, 0.003, 0], [48, -8, 15]],
  ['Lettuce', 'lettuce', '#86ad4c', 1.13, [0.00085, 0.011, 0], [37, -9, 16]],
  ['Mushroom', 'mushroom', '#ccb693', 0.71, [0.00085, 0.019, 0], [43, 9, 19, 7]],
  ['Guava', 'guava', '#b6b34b', 0.82, [0.00076, -0.007, 0], [40, -8, 10]],
  ['Nectarine', 'nectarine', '#f58b41', 0.81, [0.00097, 0, 0], [49, -8, 20]],
  ['Pomelo', 'pomelo', '#ffc155', 1.13, [0.001, -0.005, 0], [52, -8, 22]],
  ['Fig', 'fig', '#943960', 0.64, [0.00085, -0.014, 0], [39, -19, 9]],
  ['Zucchini', 'zucchini', '#608034', 1.32, [0.00052, -0.016, 0], [12, -22, 4, 5]],
  ['Cucumber', 'cucumber', '#91ac54', 1.27, [0.00062, 0.003, -0.006], [39, -4, 4, 15]],
  ['Pumpkin', 'large-orange-pumpkin', '#ef8123', 1.32, [0.001, -0.011, 0], [51, -16, 23]],
  ['Artichoke', 'globe-artichoke', '#91a960', 1.04, [0.00089, 0.009, 0], [11, -31, 2]],
  ['Butternut squash', 'butternut-squash', '#eab066', 1.42, [0.00076, -0.022, 0], [25, -24, 11]],
  ['Turnip', 'white-turnip', '#be76b5', 0.96, [0.0008, 0.001, 0], [28, -6, 13]],
  ['Passion fruit', 'passion-fruit', '#864669', 0.72, [0.00097, 0, 0], [51, -8, 19]],
]
