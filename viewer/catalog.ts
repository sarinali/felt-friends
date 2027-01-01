import { savory } from './savory.ts'
import { market } from './market.ts'
import { harvest } from './harvest.ts'
export type FacePlacement = [number, number, number]
export type Anchors = [number, number, number, number?, number?]
export type Species = [
  name: string,
  slug: string,
  color: `#${string}`,
  scale: number,
  face?: FacePlacement,
  anchors?: Anchors,
]
export const species: Species[] = [
  ['Apple', 'wool0', '#ef7761', 0.88],
  ['Onion', 'wool1', '#dca274', 0.93],
  ['Lemon', 'lemon', '#ffda58', 0.76],
  ['Banana', 'banana', '#ffe599', 1.18],
  ['Dragon fruit', 'dragon', '#f779ab', 1.08],
  ['Mango', 'ripe-mango', '#f69342', 0.98],
  ['Orange slice', 'orange-slice', '#ff921c', 0.9, [0.00078, -0.007, 0], [44, -8, 10]],
  ['Strawberry', 'berry3', '#ff4958', 0.54],
  ['Avocado', 'avocado-scan', '#83ac51', 1],
  ['Peach', 'ripe-peach', '#ff9a88', 0.82],
  ['Grapes', 'grapes1', '#ad8ad7', 1.1],
  ['Pineapple', 'pineapple1', '#edb63f', 1.73],
  ['Coconut', 'coconut0', '#ab7553', 1.1],
  ['Watermelon', 'watermelon-slice', '#ff6a68', 1.33],
  ['Cantaloupe', 'cantaloupe-half', '#ffa35c', 1.28],
  ['Honeydew', 'honeydew-melon', '#b9db8a', 1.28],
  ['Papaya', 'papaya-half', '#ff843d', 1.28],
  ...savory,
  ...harvest,
  ...market,
]
