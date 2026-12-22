import { type View } from '@/views/types/View';
import { moveArrayItem } from '~/utils/array/moveArrayItem';

export const computeViewPositionsAfterReorder = ({
  orderedViews,
  sectionViews,
  fromIndex,
  toIndex,
}: {
  orderedViews: Pick<View, 'id'>[];
  sectionViews: Pick<View, 'id' | 'position'>[];
  fromIndex: number;
  toIndex: number;
}): Record<string, number> => {
  const reorderedSectionViews = moveArrayItem(sectionViews, {
    fromIndex,
    toIndex,
  });

  const hasDistinctPositions = sectionViews.every(
    ({ position }, index) =>
      index === 0 || position > sectionViews[index - 1].position,
  );

  if (hasDistinctPositions) {
    return Object.fromEntries(
      reorderedSectionViews.map(({ id }, index) => [
        id,
        sectionViews[index].position,
      ]),
    );
  }

  const sectionViewIds = new Set(sectionViews.map(({ id }) => id));
  const positions = orderedViews.map(({ id }, position) => ({ id, position }));
  const sectionPositions = positions.filter(({ id }) => sectionViewIds.has(id));

  return Object.fromEntries([
    ...positions.map(({ id, position }) => [id, position]),
    ...reorderedSectionViews.map(({ id }, index) => [
      id,
      sectionPositions[index].position,
    ]),
  ]);
};
