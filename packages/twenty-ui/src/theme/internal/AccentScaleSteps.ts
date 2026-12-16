import { type ThemeType } from '../themeTypes';

export const ACCENT_SCALE_STEPS = [
  ['primary', 5],
  ['secondary', 5],
  ['tertiary', 3],
  ['quaternary', 2],
  ['accent3570', 8],
  ['accent4060', 8],
  ['accent1', 1],
  ['accent2', 2],
  ['accent3', 3],
  ['accent4', 4],
  ['accent5', 5],
  ['accent6', 6],
  ['accent7', 7],
  ['accent8', 8],
  ['accent9', 9],
  ['accent10', 10],
  ['accent11', 11],
  ['accent12', 12],
] as const satisfies ReadonlyArray<
  readonly [Exclude<keyof ThemeType['accent'], 'transparent'>, number]
>;
