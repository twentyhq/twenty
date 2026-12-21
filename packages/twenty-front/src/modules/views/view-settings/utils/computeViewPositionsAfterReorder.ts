import { type View } from '@/views/types/View';
import { moveArrayItem } from '~/utils/array/moveArrayItem';

export const computeViewPositionsAfterReorder = ({
  orderedViews,
  sectionViews,
  fromIndex,
  toIndex,
}: {
  orderedViews: Pick<View, 'id'>[];
  sectionViews: Pick<View, 'id'>[];
  fromIndex: number;
  toIndex: number;
}): Record<string, number> => {
  const sectionViewIds = new Set(sectionViews.map(({ id }) => id));
  const positions = orderedViews.map(({ id }, position) => ({ id, position }));
  const sectionPositions = positions.filter(({ id }) => sectionViewIds.has(id));
  const reorderedSectionViews = moveArrayItem(sectionViews, {
    fromIndex,
    toIndex,
  });

  // Sections share one order in the pills, so the other views keep their rank
  return Object.fromEntries([
    ...positions.map(({ id, position }) => [id, position]),
    ...reorderedSectionViews.map(({ id }, index) => [
      id,
      sectionPositions[index].position,
    ]),
  ]);
};
