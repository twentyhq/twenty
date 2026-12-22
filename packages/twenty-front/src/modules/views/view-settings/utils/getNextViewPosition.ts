import { type View } from '@/views/types/View';

export const getNextViewPosition = (views: Pick<View, 'position'>[]) =>
  Math.max(-1, ...views.map(({ position }) => position)) + 1;
